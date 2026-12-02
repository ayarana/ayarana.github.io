---
---
const POSTS = [
{% assign posts_pt = site.posts | where_exp: "x", "x.lang != 'en'" %}
{% for post in posts_pt %}
{% assign cover = post.image %}
{% if cover == nil or cover == '' %}
{% assign parts = post.content | split: '<img ' %}
{% if parts.size > 1 %}
{% assign cover = parts[1] | split: 'src="' | slice: 1 | first | split: '"' | first %}
{% endif %}
{% endif %}
  {
    slug: {{ post.slug | jsonify }},
    title: {{ post.title | jsonify }},
    date: {{ post.date | date: "%Y-%m-%d" | jsonify }},
    lang: {{ post.lang | default: site.lang | jsonify }},
    tags: {{ post.tags | jsonify }},
    excerpt: {{ post.description | strip_html | normalize_whitespace | jsonify }},
    cover: {{ cover | jsonify }},
    html: {{ post.content | jsonify }}
  },
{% endfor %}
];
