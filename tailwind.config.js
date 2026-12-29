/** @type {import('tailwindcss').Config} */
// Charte Mohamed, thème sombre uniquement, celle de sa page de vente : fond
// noir #07070A, cartes #111118, texte blanc cassé, accent bleu #3B3CF6 (texte
// posé dessus : blanc), vert #5ADFAB pour ce qui est validé. Inter partout.
// Les valeurs vivent dans les variables CSS de src/index.css (:root) ; ici,
// on ne fait que les nommer. Les noms sont ceux de l'espace d'origine
// (navy = titres, ink = texte…) : les écrans n'ont pas à changer.
const v = (nom) => `rgb(var(${nom}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: v('--rgb-text'),          // titres et texte fort  #f5f5fa
        ink: v('--rgb-text-2'),         // texte courant         #a2a2b5
        muted: v('--rgb-text-3'),       // texte secondaire      #74748a
        line: 'var(--color-line)',      
        'line-strong': 'var(--color-line-2)', 
        accent: v('--rgb-accent'),      
        'accent-text': v('--rgb-accent-text'), 
        'accent-light': v('--rgb-accent-hover'),
        'accent-pastel': 'var(--color-accent-soft)',
        'on-accent': v('--rgb-on-accent'), 
        canvas: v('--rgb-bg'),          // fond de page
        surface: v('--rgb-surface'),    // cartes
        panel: v('--rgb-surface-2'),    // bloc dans une carte
        // Ce qui est « validé / terminé », et les montants : le vert #5adfab.
        success: v('--rgb-success'),
        'success-bg': 'var(--color-success-soft)',
        // Les erreurs, et elles seules : #f87171.
        red: {
          50: 'rgba(248,113,113,.08)',
          100: 'rgba(248,113,113,.14)',
          200: 'rgba(248,113,113,.4)',
          600: v('--rgb-error'),
          700: v('--rgb-error'),
        },
      },
      fontFamily: {
        display: ['Inter Variable', 'Helvetica Neue', 'Arial', 'sans-serif'],
        pixel: ['Inter Variable', 'sans-serif'],
        // Les repères (numéros, petites mentions) : Inter aussi, pas de troisième police.
        mono: ['Inter Variable', 'Helvetica Neue', 'Arial', 'sans-serif'],
        title: ['Inter Variable', 'Helvetica Neue', 'Arial', 'sans-serif'],
        body: ['Inter Variable', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      backgroundImage: {
        grad: 'var(--grad)', 
      },
      boxShadow: {
        card: 'var(--ombre-carte)',
        lift: '0 24px 60px -18px rgba(0,0,0,.8)',
      },
    },
  },
  plugins: [],
}
