---
layout: post
title: "como usar as notas laterais"
description: "Página de demonstração das notas laterais e do botão de voltar ao topo. Pode apagar quando quiser."
date: 2026-12-02
lang: pt-BR
tags: ["Demo"]
permalink: /notas-laterais/
sitemap: false
---

Esta página é só uma demonstração: pode apagar o arquivo `pro/notas-laterais.md` quando quiser. Ela mostra como as notas laterais funcionam nos seus posts.

## Como escrever uma nota

No texto, coloque a marca da nota logo depois da palavra, assim: `texto[^1]`. Depois, em qualquer lugar do arquivo (de preferência no fim), escreva a nota: `[^1]: aqui vai o conteúdo da nota`. O número pode ser qualquer nome, como `[^cvss]`. O site faz o resto.

## O que acontece na tela

Em telas largas, a nota aparece na margem direita, alinhada com o ponto onde foi citada.[^1] Passe o mouse sobre o número ou sobre a nota: os dois se destacam juntos, para você saber a qual trecho ela pertence.

Quando duas notas ficam muito próximas, a segunda desce um pouco para não sobrepor a primeira.[^cvss] Isso vale também para notas longas, como esta aqui embaixo, que ocupa mais espaço na margem.[^longa]

Em telas estreitas, como a de um celular, não há margem. Nesse caso as notas vão para o fim da página, como notas de rodapé comuns, com um link para voltar ao ponto do texto.[^curta]

## Voltar ao topo

Role a página para baixo: um botão com uma seta aparece no canto inferior direito. Ao clicar, a página sobe suavemente até o começo. Perto do topo ele fica escondido.

Mais um parágrafo só para dar altura à página e deixar você testar o botão com calma. Notas e botão funcionam em qualquer post: basta usar `[^nome]` no texto e escrever a nota correspondente.

[^1]: Uma nota curta, de uma linha.
[^cvss]: Por exemplo: o CVSS dá uma nota de 0 a 10 para a gravidade de uma vulnerabilidade, mas não diz nada sobre o risco para o *seu* negócio.
[^longa]: Notas podem ter mais de uma frase, `código` e [links](https://github.com/ayarana). Esta é maior de propósito, para você ver o que acontece quando a margem fica cheia: as notas seguintes são empurradas para baixo e continuam na ordem em que aparecem no texto.
[^curta]: Nota de rodapé no fim da página.
