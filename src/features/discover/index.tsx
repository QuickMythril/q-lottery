import React from 'react'
import { Tabs, Tab, Box } from '@mui/material'
import { ActiveList } from './ActiveList'
import { HistoryList } from './HistoryList'

export default function Discover() {
  const [tab, setTab] = React.useState(0)
  return (
    <Box sx={{ p: 2 }}>
      <Tabs value={tab} onChange={(_, v) => setTab(v)}>
        <Tab label="Active" />
        <Tab label="History" />
      </Tabs>
      <Box sx={{ mt: 2 }}>
        {tab === 0 ? <ActiveList /> : <HistoryList />}
      </Box>
    </Box>
  )
}
