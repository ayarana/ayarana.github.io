(function () {
    if (window.top !== window.self) {
        window.top.location.href = window.location.href;
        return;
    }

    const cfg = window.AYARANA || {};
    const statusLogin = document.getElementById("status-login");
    const entrar = document.getElementById("entrar");
    const painel = document.getElementById("painel");
    const statusPainel = document.getElementById("status-painel");
    const pendentes = document.getElementById("pendentes");
    const aprovadas = document.getElementById("aprovadas");

    function aviso(el, txt, ok) {
        el.textContent = txt;
        el.className = "ad-status" + (ok ? " ok" : "");
    }

    if (!cfg.url || !cfg.anonKey) {
        aviso(statusLogin, "supabase-config.js is empty. fill in url and anonKey first.", false);
        return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
    script.integrity = "sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o";
    script.crossOrigin = "anonymous";
    script.onload = iniciar;
    script.onerror = function () {
        aviso(statusLogin, "could not load the supabase library.", false);
    };
    document.head.appendChild(script);

    function criar(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    function iniciar() {
        const db = window.supabase.createClient(cfg.url, cfg.anonKey);

        function cartao(m, aprovada) {
            const ad = criar("div", "ad " + (aprovada ? "a4" : "a1"));
            const barra = criar("div", "ad-barra");
            barra.append(criar("span", "", m.nome + ".exe"), criar("i", "", "_"), criar("i", "", "x"));
            const corpo = criar("div", "ad-corpo");
            const botoes = criar("div", "ad-botoes");
            const mudar = criar("button", "", aprovada ? "UNAPPROVE" : "APPROVE");
            mudar.type = "button";
            mudar.addEventListener("click", function () {
                db.from("mensagens").update({ aprovada: !aprovada }).eq("id", m.id).then(function (r) {
                    if (r.error) {
                        aviso(statusPainel, "could not update: " + r.error.message, false);
                        return;
                    }
                    carregar();
                });
            });
            const apagar = criar("button", "", "DELETE");
            apagar.type = "button";
            apagar.addEventListener("click", function () {
                if (!window.confirm("Delete this message for good?")) return;
                db.from("mensagens").delete().eq("id", m.id).then(function (r) {
                    if (r.error) {
                        aviso(statusPainel, "could not delete: " + r.error.message, false);
                        return;
                    }
                    carregar();
                });
            });
            botoes.append(mudar, apagar);
            const quando = new Date(m.criada_em).toLocaleString();
            corpo.append(
                criar("div", "ad-sub", m.nome + " - " + quando),
                criar("div", "ad-msg", m.texto),
                botoes
            );
            ad.append(barra, corpo);
            return ad;
        }

        function listar(alvo, titulo, msgs, aprovada) {
            alvo.textContent = "";
            const h = criar("div", "ad-titulo", titulo + " (" + msgs.length + ")");
            alvo.appendChild(h);
            msgs.forEach(function (m) {
                alvo.appendChild(cartao(m, aprovada));
            });
        }

        function carregar() {
            aviso(statusPainel, "loading...", true);
            db.from("mensagens")
                .select("id,nome,texto,aprovada,criada_em")
                .order("criada_em", { ascending: false })
                .limit(500)
                .then(function (r) {
                    if (r.error) {
                        aviso(statusPainel, "could not load: " + r.error.message, false);
                        return;
                    }
                    const todas = r.data || [];
                    listar(pendentes, "PENDING", todas.filter(function (m) { return !m.aprovada; }), false);
                    listar(aprovadas, "APPROVED", todas.filter(function (m) { return m.aprovada; }), true);
                    aviso(statusPainel, "", true);
                });
        }

        function atualizar(sessao) {
            if (sessao) {
                entrar.hidden = true;
                painel.hidden = false;
                document.getElementById("quem").textContent = "logged in as " + sessao.user.email;
                carregar();
            } else {
                entrar.hidden = false;
                painel.hidden = true;
            }
        }

        db.auth.getSession().then(function (r) {
            atualizar(r.data.session);
        });
        db.auth.onAuthStateChange(function (evento, sessao) {
            atualizar(sessao);
        });

        document.getElementById("google").addEventListener("click", function () {
            aviso(statusLogin, "opening google...", true);
            db.auth
                .signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: window.location.origin + window.location.pathname }
                })
                .then(function (r) {
                    if (r.error) {
                        aviso(statusLogin, "could not start google login: " + r.error.message, false);
                    }
                });
        });

        document.getElementById("sair").addEventListener("click", function () {
            db.auth.signOut();
        });
        document.getElementById("atualizar").addEventListener("click", carregar);
    }
})();
