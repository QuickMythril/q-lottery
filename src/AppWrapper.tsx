import { GlobalProvider } from 'qapp-core';
import Layout from './styles/Layout';
import { Toaster } from './components/Toaster';
import ThemeProviderWrapper from './styles/theme/theme-provider';
import { publicSalt } from './qapp-config';

export const AppWrapper = () => {
  return (
    <GlobalProvider
      config={{
        auth: {
          balanceSetting: {
            interval: 180000,
            onlyOnMount: false,
          },
          authenticateOnMount: true,
        },
        publicSalt: publicSalt,
        appName: 'Q-Lottery',
      }}
    >
      <ThemeProviderWrapper>
        <Layout />
        <Toaster />
      </ThemeProviderWrapper>
    </GlobalProvider>
  );
};
