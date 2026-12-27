import type { ColorFamily, SurveyedColors } from "../domain/colorNaming";

/*
 * Results of the xkcd color survey, where visitors named random colors:
 * https://blog.xkcd.com/2010/05/03/color-survey-results/ (CC0)
 *
 * Names are grouped by their last word: "army green" and "olive" are green.
 * `shades` are the colors named "light green", "green" and "dark green".
 */
export const colorSurvey: Readonly<Record<ColorFamily, SurveyedColors>> = {
  white: {
    shades: { plain: "#ffffff" },
    colors: `
      ffffe4 ffffff
    `,
  },
  black: {
    shades: { plain: "#000000" },
    colors: `
      070d0d 000000
    `,
  },
  gray: {
    shades: { light: "#d8dcd6", plain: "#929591", dark: "#363737" },
    colors: `
      947e94 997570 6b7c85 3c4142 95a3a6 1f3b4d 89a0b0 7ea07a b7c9e2 8d8468 fdfdfe 978a84
      7d7f7c c8aca9 86775f 7a687f 6f828a 866f85 77926f 748b97 59656d 96ae8d d8dcd6 607c8e
      363737 929591
    `,
  },
  red: {
    shades: { light: "#ff474c", plain: "#e50000", dark: "#840000" },
    colors: `
      850e04 ff073a db5856 a90308 af2f0d fe2f4a a50055 b9484e c0022f ec2d01 be013c 990147
      f43605 922b05 b0054b aa2704 fa4224 fe0002 f5054f f7022a d3494e bb3f3f fc2647 3c0008
      9f2305 a24857 7b0323 9e3623 d9544d fd411e 9a0200 980002 ff000d f10c45 8c000f ff474c
      8f1402 840000 650021 e50000
    `,
  },
  orange: {
    shades: { light: "#fdaa48", plain: "#f97306", dark: "#c65102" },
    colors: `
      ca6b02 ffe5ad fe4b03 f0833a c14a09 c45508 f0944d ff964f ffab0f ff724c cd5909 dc4d01
      ffd8b1 c87606 fb7d07 b96902 d8863b ff5b00 de7e5d f8481c cb7723 fcb001 ffa756 fd3c06
      c65102 fdaa48 c04e01 ffb07c f97306
    `,
  },
  yellow: {
    shades: { light: "#fffe7a", plain: "#ffff14", dark: "#d5b60a" },
    colors: `
      c2b709 d0e429 fff917 ffdf22 fdb915 ffda03 fce166 ddd618 f1f33f bfac05 b29705 fafe4b
      fdee73 fffd37 feff7f d0fe1d c7c10c cfff04 fffd74 d0c101 c6f808 ffad01 d5ab09 fffe71
      fffe40 fdff38 eedc5b c9b003 c2be0e fec615 fffd01 cdc50a c9ff27 cdfd02 fffe7a ffff84
      d2bd0a d5b60a ffff14
    `,
  },
  green: {
    shades: { light: "#96f97b", plain: "#15b01a", dark: "#033500" },
    colors: `
      56ae57 a8ff04 69d84f 70b23f 388004 61de2a 05ffa6 a6c875 a7ffb5 b2fba5 63b365 8ee53f
      b7e1a1 bdf8a3 6f6c0a 009337 c8ffb0 a9be70 40fd14 b6c406 9dff00 c4fe82 2cfa1f 0cdc73
      b1fc99 76fda8 53fe5c 4efd54 bcf5a6 90fda9 c2ff89 014600 96b403 089404 8fae22 728f02
      699d4c a0bf16 5c8b15 1bfc06 606602 758000 6f7c00 21c36f 4b6113 4da409 b1d27b 9af764
      a6fbb2 3eaf76 bffe28 8cff9e 94ac02 33b864 889717 75b84f 9cbb04 adf802 35ad6b cffdbc
      0add08 87fd05 548d44 3ae57f 87a922 25ff29 aeff6e 8f9805 51b73b 58bc08 2fef10 2dfe54
      0aff02 35530a 50a747 04f489 20c073 9db92c 638b27 419c03 b1ff65 befd73 6ba353 02c14d
      2a7e19 2bb179 ccfd7f 99cc04 019529 5cb200 6c7a0e 044a05 b9cc81 61e160 65fe08 84b701
      5fa052 a8b504 3d9973 76a973 0bf77d 2baf6a aefd6c 05480d 98f6b0 11875d 287c37 94b21c
      9be5aa 8cfd7e 658d6d 005249 bff128 667c3e 94a617 062e03 7ebd01 748500 706c11 002d04
      749551 b9ff66 9dc100 7efbb3 657432 08ff08 6fc276 8ffe09 4f9153 728639 3c4d03 25a36f
      75fd63 21fc0d 048243 667e2c d1ffbd 02590f 89a203 7bb274 526525 028f1e 39ad48 a4be5c
      7a9703 12e193 6a6e09 0a481e 82a67d 373e02 88b378 10a674 154406 76cd26 74a662 acbf69
      b0dd16 789b73 658b38 5ca904 0b4008 4b5d16 a9f971 b0ff9d 8eab12 9aae07 02ab2e 7af9ab
      137e6d 8fff9f c0fb2d 3f9b0b 0cff0c aaff32 53fca1 677a04 c7fdb5 6e750e 01ff07 06470c
      033500 89fe05 96f97b 15b01a
    `,
  },
  blue: {
    shades: { light: "#95d0fc", plain: "#0343df", dark: "#00035b" },
    colors: `
      acc2d9 d4ffff 0c06f7 3778bf 2242c7 1f6357 507b9c 5684ae 3a2efe 26538d 7bf2da 107ab0
      31668a 247afd 78d1b6 3a18b1 02066f 214761 3c73a8 021bf9 4b57db 015482 d6fffe 56fca2
      3e82fc 4f738e cafffb 152eff 63f7b4 0339f8 c3fbf4 8b88f8 0203e2 0a437a 0e87cc c4fff7
      bdf6fe 29465b 3f829d 016795 040348 4984b8 1805db 06b1c4 3b719f 9dbcd4 475f94 436bad
      00022e 000435 42b395 0804f9 0d75f8 8ab8fe 02ccfe 155084 000133 2e5a88 26f7fd 8af1fe
      661aee 6140ef 276ab3 6488ea 056eee 004577 014182 3b5b92 01889f 3d7afd 5f34e7 658cbb
      510ac9 010fcc 8f99fb c6fcff 01386a 5a86ad 04d9ff d7fffe 4e7496 d5ffff 448ee4 49759c
      030aa7 02d8e9 a2bffe 06b48b 0b8b87 632de9 b1d1fc 0652ff 5170d7 5e819d 601ef9 2c6fbb
      020035 03719c 5a7d9a 047495 5b7c99 040273 6b8ba4 a2cffe d0fefe 01153e 0165fc 001146
      0504aa 00035b 75bbfd 95d0fc 0343df
    `,
  },
  purple: {
    shades: { light: "#bf77f6", plain: "#7e1e9c", dark: "#35063e" },
    colors: `
      952e8f 533cc6 966ebd ac86a8 430541 ca9bf7 720058 9900fa 751973 734a65 4e0550 8d5eb7
      a552e6 ad03de a442a0 c95efb 5d1451 280137 805b87 895b7b 490648 1f0954 a66fb5 c071fe
      e4cbff 76424e 2a0134 edc8ff c760ff f6cefc 6241c7 820747 a55af4 ad0afd 9e43a2 9e0168
      6d5acf cb00f5 aa23ff eecffe 916e99 ceaefa a00498 9c6da5 825f87 dfc5fe 84597e 826d8c
      c94cbe db4bda 910951 887191 5d06e9 caa0ff 856798 34013f bc13fe 5729ce d6b4fc 703be7
      d648d7 b790d4 36013f 4b006e be03fd 380282 cea2fd 35063e c79fef 9a0eea bf77f6 7e1e9c
    `,
  },
  pink: {
    shades: { light: "#ffd1df", plain: "#ff81c0", dark: "#cb416b" },
    colors: `
      ff0789 dd85d7 e78ea5 ff63e9 ff6f52 ffb2d0 da467d c87f89 ff9a8a f6688e fb5ffc d767ad
      d1768f ff6163 d90166 c77986 fb5581 fe828c ff69af c74767 f504c9 c27e79 f36196 fff4f2
      df4ec8 cd7584 ff0490 ff7fa7 fdc1c5 a0025c f075e6 c3909b c83cb9 ffc5cb fe02a2 de9dac
      fdb0c0 c88d94 ff08e8 ba6873 fa2a55 ca7b80 fe46a5 fe83cc cc7a8b ffbacd d5869d e03fd8
      d58a94 b5485d ce5dae fa5ff7 fe2c54 fe019a f7879a fe7b7c ffb7ce cb0162 c0737a 960056
      ffcfdc fe01b1 cf6275 ffd1df cb416b ff028d c20078 ff81c0
    `,
  },
  brown: {
    shades: { light: "#ad8150", plain: "#653700", dark: "#341c02" },
    colors: `
      d3b683 ad900d 7d7103 410200 8b3103 cba560 1d0200 b2713d ab7e4c 6e1005 964e02 ae8b0c
      673a3f 696006 947706 6b4247 ac7e04 876e4b 886806 b25f03 c4a661 b17261 885f01 836539
      7f5112 645403 7a5901 60460f b16002 7b5804 b27a01 7a6a4f 9b7a01 7f7053 544e03 b79400
      411900 b1916e be6400 8b2e16 696112 7f2b0a 341c02 ad8150 653700
    `,
  },
  beige: {
    shades: { light: "#fffeb6", plain: "#e6daa6", dark: "#ac9362" },
    colors: `
      fcfc81 d99b82 c9d179 fff39a ffe36e bccb7a fffeb6 fbeeac ac9362 af884a ffffc2 e6daa6
      d1b26f
    `,
  },
  turquoise: {
    shades: { light: "#7ef4cc", plain: "#06c2ac", dark: "#045c5a" },
    colors: `
      4c9085 5e9b8a 017374 0cb577 08787f 719f91 5f9e8f 00fbb0 41fdfe 2afeb7 00555a b7fffa
      b8ffeb 32bf84 0bf9ea a5fbd5 0ffef9 82cbb2 01f9c6 8cffdb 05696b acfffc 0a888a 7ef4cc
      045c5a 90e4c1 014d4e 13eac9 00ffff 06c2ac 029386
    `,
  },
};
