const VISTAS = [
    ["imgs/tex/pedra14.jpg", "imgs/Jupiter_is_t_07005.gif"],
    ["imgs/tex/pedra43.jpg", "imgs/3EAKEWMFEOSEQ3LHTR3EXRX5WRT6275B.gif"],
    ["imgs/tex/pedra14.jpg", "imgs/pizza-dance.gif"],
    ["imgs/tex/metal6.jpg", "imgs/purpleblood.gif"],
    ["imgs/tex/couro0.jpg", "imgs/angel1.gif"],
    ["imgs/tex/couro0.jpg", "imgs/gumshoe-gooper-hypnospace-outlaw.gif"]
];

function idiomaDe(p) {
    const l = String(p.lang || "pt").toLowerCase();
    return l.indexOf("en") === 0 ? "en" : "pt";
}

function desenharNotas(container, lista, vazio) {
    container.textContent = "";
    if (!lista.length) {
        if (vazio) {
            const aviso = document.createElement("div");
            aviso.className = "vazio-nota";
            aviso.textContent = vazio;
            container.appendChild(aviso);
        }
        return;
    }
    lista.forEach(function (p) {
        const i = POSTS.indexOf(p);
        const v = VISTAS[i % VISTAS.length];
        const link = document.createElement("a");
        link.className = "quadro-nota";
        link.href = "read.html#/" + encodeURIComponent(p.slug);

        const frame = document.createElement("div");
        frame.className = "moldura-nota";

        const plate = document.createElement("span");
        plate.className = "placa";
        plate.textContent = "no. " + (POSTS.length - i) + " / " + p.date;

        const view = document.createElement("div");
        view.className = "vista";
        view.style.backgroundImage = "url(" + v[0] + ")";
        const img = document.createElement("img");
        if (p.cover) {
            view.classList.add("capa");
            img.src = p.cover;
        } else {
            img.src = v[1];
        }
        img.alt = "";
        view.appendChild(img);

        const title = document.createElement("span");
        title.className = "sticky-title";
        title.textContent = p.title;

        const text = document.createElement("div");
        text.className = "texto";
        text.textContent = p.excerpt.length > 150 ? p.excerpt.slice(0, 147) + "..." : p.excerpt;

        const tags = document.createElement("span");
        tags.className = "etq";
        tags.textContent = p.tags.map(function (t) { return "#" + t; }).join(" ");

        const idioma = idiomaDe(p);
        const selo = document.createElement("img");
        selo.className = "selo-idioma";
        selo.src = "imgs/selo-" + idioma + ".svg";
        selo.alt = idioma === "en" ? "English" : "Português";
        selo.title = selo.alt;

        frame.append(plate, view, title, text, tags, selo);
        link.appendChild(frame);
        container.appendChild(link);
    });
}
