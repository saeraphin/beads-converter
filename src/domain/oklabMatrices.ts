/*
 * OKLab conversion matrices by Björn Ottosson:
 * https://bottosson.github.io/posts/oklab/
 */
export type Triplet = readonly [number, number, number];
export type Matrix = readonly [Triplet, Triplet, Triplet];

export const LINEAR_RGB_TO_LMS: Matrix = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];

export const LMS_TO_OKLAB: Matrix = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];

/*
 * "Toe" that brings the lightness of dark colors close to CIELAB, by the same author:
 * https://bottosson.github.io/posts/colorpicker/#intermission---a-new-lightness-estimate-for-oklab
 */
export const OKLAB_TOE = { k1: 0.206, k2: 0.03 };
