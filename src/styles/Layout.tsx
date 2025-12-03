import { Outlet } from 'react-router-dom';
import { useIframe } from '../hooks/useIframeListener';
import { Box, Container } from '@mui/material';

const Layout = () => {
  useIframe();
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        color: 'text.primary',
        py: { xs: 2, sm: 3 },
      }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Outlet /> {/* This is where page content will be rendered */}
      </Container>
    </Box>
  );
};

export default Layout;
