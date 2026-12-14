/* =====================================================================
   INOVA AWARDS — CONFIGURAÇÃO
   Este é o único arquivo que precisa ser editado para mudar dados do
   evento. Depois de editar, publique de novo (npm run deploy).
   ===================================================================== */
window.AWARDS_CONFIG = {
  // ---- Demonstração (portfólio): o formulário funciona, mas nada é enviado nem cobrado ----
  DEMO: true,

  // ---- Pix (o valor é calculado sozinho: ingressos × PRECO) ----
  PIX_CHAVE: "+5511999990000",        // chave Pix. Telefone sempre com +55 e DDD, só números
  PIX_EXIBIR: "(11) 99999-0000",      // como a chave aparece na tela
  PIX_RECEBEDOR: "LIDER DEMO",       // nome de quem recebe (até 25 letras, sem acento)
  PIX_CIDADE: "TUPA",                 // cidade de quem recebe (até 15 letras, sem acento)
  PIX_USAR_CODIGO: true,              // false = Pix sem identificador (use se algum banco recusar)

  // ---- Líder dos jovens ----
  LIDER_NOME: "Líder Demo",
  LIDER_APELIDO: "Líder",
  LIDER_WHATSAPP: "5511999990000",    // 55 + DDD + número, só números
  LIDER_EXIBIR: "(11) 99999-0000",

  // ---- Ingressos ----
  CARTAO_TAXA: 4.98,                  // % da taxa do cartão, repassada a quem paga (confira na sua conta do Mercado Pago)
  PRECO: 15,                          // valor de cada ingresso, em reais
  MAX: 10,                            // máximo de ingressos por inscrição

  // ---- Local e data ----
  LOCAL_NOME: "Igreja Batista de Tupã",
  ENDERECO: "Rua Canadá, 625, Parque das Nações, Tupã - SP",
  EVENTO: "2026-12-19T19:30:00-03:00", // data e hora de início (horário de Brasília)
  DURACAO_HORAS: 5                     // por quanto tempo o site mostra "A noite chegou"
};
