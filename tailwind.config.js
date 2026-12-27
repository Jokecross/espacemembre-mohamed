/** @type {import('tailwindcss').Config} */
// Charte Mohamed, thème clair uniquement, celle de sa page de vente : papier
// crème #F7F5EF, cartes blanches, encre marine #14182B, accent doré #E9BC5A
// (texte posé dessus : la marine), vert #1E8A5B pour ce qui est validé.
// Space Grotesk pour les titres, Inter pour le reste.
// Les valeurs vivent dans les variables CSS de src/index.css (:root) ; ici,
// on ne fait que les nommer. Les noms sont ceux de l'espace d'origine
// (navy = titres, ink = texte…) : les écrans n'ont pas à changer.
const v = (nom) => `rgb(var(${nom}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: v('--rgb-text'),          // titres et texte fort  #1d2022
        ink: v('--rgb-text-2'),         // texte courant         #656668
        muted: v('--rgb-text-3'),       // texte secondaire      #737476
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
        // Ce qui est « validé / terminé », et les montants : le vert #12805c.
        success: v('--rgb-success'),
        'success-bg': 'var(--color-success-soft)',
        // Les erreurs, et elles seules : #b3310f.
        red: {
          50: 'rgba(179,49,15,.06)',
          100: 'rgba(179,49,15,.12)',
          200: 'rgba(179,49,15,.32)',
          600: v('--rgb-error'),
          700: v('--rgb-error'),
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'Inter Variable', 'Helvetica Neue', 'Arial', 'sans-serif'],
        pixel: ['Space Grotesk', 'Inter Variable', 'sans-serif'],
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
        lift: '0 24px 60px -18px rgba(20,24,43,.28)',
      },
    },
  },
  plugins: [],
}
