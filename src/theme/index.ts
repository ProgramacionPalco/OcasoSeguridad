// Tema "modo sol": profesional y legible a pleno sol.
// - Cabeceras azul marino sólido con texto blanco (máximo contraste con reflejos).
// - Contenido en tarjetas blancas sobre gris muy claro, con un borde nítido.
// - Acciones principales en azul marino; el amarillo de marca solo resalta
//   (pestaña activa, botón flotante), siempre con texto negro encima.
export const colors = {
  bg: '#ECEFF3',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#E3E7ED',
  border: '#B3BCC9',
  borderStrong: '#5A6577',

  text: '#0A0F1A',
  textMuted: '#253044',
  textFaint: '#4A5567',

  // Acento dorado oscuro: para texto, iconos y bordes sobre fondos claros.
  gold: '#7A4D00',
  goldDeep: '#5C3900',
  goldSoft: 'rgba(255, 193, 7, 0.26)',
  // Amarillo de marca: solo como relleno, siempre con texto onGold (negro).
  goldFill: '#FFC107',
  onGold: '#0A0700',
  // Texto/iconos sobre rellenos oscuros (azul, verde, rojo).
  onAccent: '#FFFFFF',

  // Azul marino de la marca: cabeceras y acción principal.
  brand: '#0B1F3A',
  brandDeep: '#071428',
  brandSoft: 'rgba(11, 31, 58, 0.08)',
  brandLine: 'rgba(255, 255, 255, 0.16)',
  onBrand: '#FFFFFF',
  onBrandMuted: '#C9D3E3',

  success: '#0A7A3A',
  successSoft: 'rgba(10, 122, 58, 0.13)',
  danger: '#B4121A',
  dangerSoft: 'rgba(180, 18, 26, 0.11)',
  info: '#0A56BD',
  infoSoft: 'rgba(10, 86, 189, 0.11)',
  warning: '#8A4F00',
  warningSoft: 'rgba(138, 79, 0, 0.13)',

  overlay: 'rgba(5, 9, 18, 0.62)',
};

export const gradients = {
  gold: ['#FFCA28', '#FFC107'] as const,
  header: ['#0E2545', '#0B1F3A'] as const,
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  h1: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.6 },
  h2: { fontSize: 23, fontWeight: '800' as const, letterSpacing: -0.4 },
  h3: { fontSize: 19, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 17, fontWeight: '500' as const },
  label: { fontSize: 15, fontWeight: '700' as const },
  caption: { fontSize: 14, fontWeight: '600' as const },
  overline: { fontSize: 13, fontWeight: '800' as const, letterSpacing: 1, textTransform: 'uppercase' as const },
};

export const shadow = {
  card: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
};
