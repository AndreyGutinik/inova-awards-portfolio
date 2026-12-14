/** Taxa do cartão repassada a quem paga: o total é arredondado para cima ao centavo, para a taxa cobrir o custo. */
export function cardTotal(base, ratePercent) {
  const rate = ratePercent / 100;
  return Math.ceil((base / (1 - rate)) * 100 - 1e-9) / 100;
}

export const cardFee = (base, ratePercent) => Math.round((cardTotal(base, ratePercent) - base) * 100) / 100;
