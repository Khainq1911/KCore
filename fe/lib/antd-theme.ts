import type { ThemeConfig } from 'antd';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#8BC34A',        // --primary-container (Brand Lime)
    colorBgContainer: '#FFFFFF',    // --surface-container-lowest
    colorBgLayout: '#F9F9FF',       // --background
    colorText: '#151C27',           // --on-surface
    colorTextSecondary: '#424939',  // --on-surface-variant
    colorBorder: '#C2C9B4',         // --outline-variant
    colorError: '#BA1A1A',          // --error
    borderRadius: 8,                // --radius
    fontFamily: 'var(--font-inter), sans-serif',
  },
  components: {
    Button: {
      colorPrimary: '#8BC34A',
      colorPrimaryHover: '#9ED75B', // --inverse-primary
      colorPrimaryActive: '#3E6A00', // --primary
      colorTextLightSolid: '#2D4E00', // --on-primary-container
    }
  }
};
