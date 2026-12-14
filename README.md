# Inova Awards

Site de uma noite de premiação dos jovens de uma igreja batista (Tupã, SP): página do evento com abertura animada,
troféu 3D, galeria, contagem regressiva, inscrição com ingresso dourado para baixar e pagamento por Pix, dinheiro ou cartão.

**Demonstração:** https://andreygutinik.github.io/inova-awards-portfolio/

> Este repositório é um **portfólio**. O site real usou Firebase (Firestore, Auth, Cloud Functions) e o Mercado Pago, que
> já foram desativados. Nesta versão o formulário funciona, mas nada é enviado nem cobrado (`DEMO: true` em
> `public/config.js`), e os dados de contato e de Pix são fictícios.

## O que tem aqui

- **Front-end:** Vite, JavaScript puro (módulos), GSAP e Lenis para animação e rolagem, Three.js para o troféu 3D.
- **Ingresso:** gerado no navegador (canvas) como imagem PNG, com o nome da pessoa.
- **Pix:** QR Code e "copia e cola" gerados no navegador (`src/lib/pix.js`, payload EMV com CRC16).
- **Back-end (em `functions/` e `firestore.rules`):** Cloud Functions para criar o Pix e cobrar cartão no Mercado Pago, confirmar
  o pagamento por webhook com assinatura HMAC e marcar a inscrição como paga. As regras do Firestore validam cada inscrição.
- **Testes:** Vitest com jsdom (`npm test`).

## Rodar

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes
npm run build    # gera dist/
```

A publicação no GitHub Pages é automática a cada push na `main` (`.github/workflows/pages.yml`).

## Créditos

As fontes **Vorn**, **Kiltier** e **Artlab** são licenciadas pela Envato para o autor. Os arquivos em `public/fonts` são subconjuntos (só as letras que o site usa) e existem apenas para o funcionamento deste site.

**Não reutilize, redistribua nem baixe essas fontes para outros projetos.** Para usá-las, adquira a licença na Envato.
