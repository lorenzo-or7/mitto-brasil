import { smooth } from './motion';

/**
 * Estado mutável da jornada, escrito pelas seções e lido a cada quadro pelo palco 3D
 * (adaptado de PULSE). Objeto simples de propósito: nenhum render React por quadro.
 */
export const journey = {
  /** progresso do storytelling fixado, 0..1 */
  story: 0,
  /** ato 0..3 */
  act: 0,
  /** posição de rolagem (px) onde o pin do storytelling começa */
  storyStart: 0,
  /** posição de rolagem (px) onde o storytelling termina */
  storyEnd: 0,
  storyReady: false,
  /** autoplay pausado por drawer/menu aberto */
  overlayOpen: false,
};

/**
 * Atos do storytelling, derivados apenas do progresso (iguais ao rolar para frente e para trás).
 * Substitui o pulseActs do PULSE: sem giro de 360°, só rotações frontais parciais.
 */
export function storyActs(p: number) {
  return {
    origin: 1 - smooth(0.18, 0.3, p),
    detail: smooth(0.2, 0.32, p) * (1 - smooth(0.44, 0.56, p)),
    fruit: smooth(0.46, 0.58, p) * (1 - smooth(0.78, 0.9, p)),
    orbit: smooth(0.46, 0.76, p),
    disperse: smooth(0.74, 0.96, p),
    moment: smooth(0.72, 0.84, p),
  };
}
