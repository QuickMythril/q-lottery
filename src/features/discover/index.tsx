import React from 'react';
import {
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { ActiveList } from './ActiveList';
import { HistoryList } from './HistoryList';

export default function Discover() {
  const [expandedActive, setExpandedActive] = React.useState(true);
  const [expandedHistory, setExpandedHistory] = React.useState(false);

  return (
    <Box sx={{ p: 2, display: 'grid', gap: 2 }}>
      <Accordion
        expanded={expandedActive}
        onChange={(_, exp) => setExpandedActive(exp)}
        TransitionProps={{ unmountOnExit: false }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ fontWeight: 600 }}>Active</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <ActiveList />
        </AccordionDetails>
      </Accordion>

      <Accordion
        expanded={expandedHistory}
        onChange={(_, exp) => setExpandedHistory(exp)}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ fontWeight: 600 }}>History</Typography>
        </AccordionSummary>
        <AccordionDetails>
          {/* Only mount when expanded, to avoid unnecessary API calls */}
          {expandedHistory ? <HistoryList /> : null}
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
