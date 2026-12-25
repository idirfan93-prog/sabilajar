window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#05588a',
          navyDark: '#033d61',
          sky: '#00a6e3',
          skySoft: '#e6f6fc',
          magenta: '#f0186b',
          magentaSoft: '#fde8f0',
          canvas: '#f4f7fb',
          surface: '#ffffff',
          line: '#e2e8f0',
          ink: '#1e293b',
          muted: '#64748b',
          success: '#10b981',
          successSoft: '#ecfdf5',
          warning: '#f59e0b',
          warningSoft: '#fffbeb'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  }
};