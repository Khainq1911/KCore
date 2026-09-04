import type { ThemeConfig } from 'antd';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#16A34A',        // Brand-600 (Stitch Emerald)
    colorPrimaryHover: '#15803D',   // Brand-700
    colorPrimaryActive: '#166534',  // Brand-800
    colorBgContainer: '#FFFFFF',    // Surface Lowest
    colorBgLayout: '#F8FAFC',       // Background Slate-50
    colorText: '#0F172A',           // Slate-900
    colorTextSecondary: '#475569',  // Slate-600
    colorBorder: '#E2E8F0',         // Slate-200
    colorError: '#E11D48',          // Rose-600
    colorErrorHover: '#BE123C',     // Rose-700
    colorErrorActive: '#9F1239',    // Rose-800
    borderRadius: 8,
    fontFamily: 'var(--font-inter), sans-serif',
  },
  components: {
    Button: {
      colorPrimary: '#16A34A',
      colorPrimaryHover: '#15803D',
      colorPrimaryActive: '#166534',
      colorTextLightSolid: '#FFFFFF',
      defaultColor: '#0F172A',
      defaultBg: '#FFFFFF',
      defaultBorderColor: '#E2E8F0',
      defaultHoverBg: '#F8FAFC',
      defaultHoverColor: '#16A34A',
      defaultHoverBorderColor: '#16A34A',
      defaultActiveBg: '#F0FDF4',
      defaultActiveColor: '#15803D',
      defaultActiveBorderColor: '#15803D',
      textHoverBg: '#F0FDF4',
      textTextColor: '#475569',
      dangerColor: '#E11D48',
      dangerShadow: 'none',
      primaryShadow: '0 2px 8px rgba(22, 163, 74, 0.2)',
    }
  }
};
