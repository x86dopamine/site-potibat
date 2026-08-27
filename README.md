# Site oficial da FRC 9048 Potibat

Site institucional estático da equipe FRC 9048 Potibat, com informações sobre a equipe, robôs, projetos de impacto e patrocinadores.

## Estrutura

- `index.html`: conteúdo e estrutura da página.
- `styles.css`: estilos e layout responsivo.
- `script.js`: interações da página.
- `assets/`: imagens, vídeos, logos e dependências locais.
- `netlify.toml`: configuração de publicação e cabeçalhos do Netlify.

## Visualização local

Na pasta do projeto, execute:

```bash
python -m http.server 4173
```

Depois acesse `http://localhost:4173`.

## Publicação no Netlify

1. No Netlify, selecione **Add new project** e **Import an existing project**.
2. Escolha **GitHub** e autorize o acesso ao repositório deste site.
3. Mantenha a branch de produção como `main`.
4. Não informe comando de build.
5. Use `.` como diretório de publicação. O Netlify também detectará essas opções pelo `netlify.toml`.
6. Selecione **Deploy site**.

Depois da primeira publicação, todo novo commit enviado para a branch `main` será publicado automaticamente pelo Netlify.
