(function () {
    const cfg = window.AYARANA || {};
    const form = document.getElementById("form");
    const status = document.getElementById("status");
    const botao = document.getElementById("enviar");
    const lista = document.getElementById("mensagens");
    const configurado = Boolean(cfg.url && cfg.anonKey);

    const MODELOS = [
        ["CONGRATULATIONS!!!", "you are the 1,000,000th reader. you won a message:", "CLAIM PRIZE"],
        ["WARNING!!!", "virus detected. (it is a hello)", "REMOVE VIRUS"],
        ["HOT TIP!!!", "local tabs hate this one weird site:", "LEARN MORE"],
        ["YOU HAVE MAIL!!!", "1 new message from someone who is always watching:", "OPEN NOW"],
        ["FREE!!! FREE!!!", "click here for a free greeting:", "GET IT FREE"]
    ];

    function criar(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    function anuncio(m, i) {
        const modelo = MODELOS[i % MODELOS.length];
        const ad = criar("div", "ad a" + (i % MODELOS.length + 1));
        const barra = criar("div", "ad-barra");
        barra.append(criar("span", "", m.nome + ".exe"), criar("i", "", "_"), criar("i", "", "x"));
        const corpo = criar("div", "ad-corpo");
        const botoes = criar("div", "ad-botoes");
        botoes.append(criar("span", "", modelo[2]), criar("span", "", "no thanks"));
        corpo.append(
            criar("div", "ad-chamada", modelo[0]),
            criar("div", "ad-sub", modelo[1].replace(/:$/, "") + " (from " + m.nome + ")"),
            criar("div", "ad-msg", "“" + m.texto + "”"),
            botoes
        );
        ad.append(barra, corpo);
        return ad;
    }

    function mostrar(msgs) {
        lista.textContent = "";
        if (!msgs.length) {
            lista.appendChild(anuncio({ nome: "nobody", texto: "no messages yet. be the first." }, 1));
            return;
        }
        msgs.forEach((m, i) => lista.appendChild(anuncio(m, i)));
    }

    function aviso(txt, ok) {
        status.textContent = txt;
        status.className = "ad-status" + (ok ? " ok" : "");
    }

    if (!configurado) {
        botao.disabled = true;
        aviso("(the guestbook is not plugged in yet - come back soon!)", false);
        return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
    script.integrity = "sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o";
    script.crossOrigin = "anonymous";
    script.onload = iniciar;
    script.onerror = function () {
        aviso("could not load the guestbook. try again later.", false);
    };
    document.head.appendChild(script);

    function iniciar() {
        const db = window.supabase.createClient(cfg.url, cfg.anonKey);

        db.from("mensagens")
            .select("nome,texto,criada_em")
            .eq("aprovada", true)
            .order("criada_em", { ascending: false })
            .limit(100)
            .then(function (r) {
                if (r.error) {
                    return;
                }
                mostrar(r.data || []);
            });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            if (document.getElementById("site").value) return;
            const nome = document.getElementById("nome").value.trim();
            const texto = document.getElementById("texto").value.trim();
            if (!nome || !texto) return;
            let ultimo = 0;
            try {
                ultimo = Number(localStorage.getItem("ayarana-gb") || 0);
            } catch (err) {
                ultimo = 0;
            }
            if (Date.now() - ultimo < 60000) {
                aviso("slow down! one message per minute.", false);
                return;
            }
            botao.disabled = true;
            aviso("sending...", true);
            db.from("mensagens")
                .insert({ nome: nome, texto: texto }, { returning: "minimal" })
                .then(function (r) {
                    botao.disabled = false;
                    if (r.error) {
                        console.error(r.error);
                        aviso("oops, it did not work. try again later. (" + (r.error.code || r.error.message) + ")", false);
                        return;
                    }
                    try {
                        localStorage.setItem("ayarana-gb", String(Date.now()));
                    } catch (err) {
                        ultimo = 0;
                    }
                    form.reset();
                    aviso("message sent! it will appear here once I approve it.", true);
                });
        });
    }
})();
