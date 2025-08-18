// src/features/lottery/DeployLottery.tsx
import React, { useEffect, useMemo, useState } from "react"
import { Box, Button, Paper, Stack, TextField, Typography, Divider, Collapse, FormControlLabel, Switch } from "@mui/material"
import { Banner } from "../../components/Banner"
import { CopyField } from "../../components/CopyField"
import { buildLotteryDataBytes, toBase64 } from "../../lib/lottery/dataBytes"
import { createCreationBytes } from "../../lib/lottery/api"
import { deployAT } from "../../lib/lottery/wallet"
import LOTTERY_CODE_BYTES from "../../lib/lottery/code"
import { generateDefaultName, generateDescription, generateTags } from "../../lib/lottery/meta"
import { ActiveList } from "../discover/ActiveList"
import { HistoryList } from "../discover/HistoryList"

type DeployResult = Record<string, unknown> | null

export default function DeployLottery() {
  const [sleepMinutes, setSleepMinutes] = useState<number>(1440)
  const [minimumQort, setMinimumQort] = useState<number>(2.5)

  // Advanced fields
  const [name, setName] = useState<string>(generateDefaultName(sleepMinutes))
  const [description, setDescription] = useState<string>(generateDescription(minimumQort))
  const [tags, setTags] = useState<string>(generateTags(minimumQort).join(", "))
  const [amount, setAmount] = useState<number>(0.2)      // QORT
  const [assetId, setAssetId] = useState<number>(0)
  const [type] = useState<string>("LOTTERY")
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false)

  // Ops state
  const [busy, setBusy] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [creationBytes, setCreationBytes] = useState<string>("")
  const [result, setResult] = useState<DeployResult>(null)

  // Auto-fill on input changes
  useEffect(() => { setName(generateDefaultName(sleepMinutes)) }, [sleepMinutes])
  useEffect(() => {
    setDescription(generateDescription(minimumQort))
    setTags(generateTags(minimumQort).join(", "))
  }, [minimumQort])

  const createDisabled = false
  const deployDisabled = !creationBytes

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const dataBytes = buildLotteryDataBytes({ sleepMinutes, minimumQort })
      const body = {
        ciyamAtVersion: 2,
        codeBytesBase64: LOTTERY_CODE_BYTES,
        dataBytesBase64: toBase64(dataBytes),
        numCallStackPages: 0,
        numUserStackPages: 0,
        minActivationAmount: 0
      }
      const creation = await createCreationBytes(body)
      setCreationBytes(creation)
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      setBusy(false)
    }
  }

  async function onDeploy() {
    if (!creationBytes) return
    setError(null)
    setBusy(true)
    try {
      const resp = await deployAT({
        name,
        description,
        tags,
        creationBytes,
        amount,
        assetId,
        type,
      })
      setResult(resp as any)
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      setBusy(false)
    }
  }

  const atAddress = useMemo(() => {
    if (!result) return ""
    const r = result as any
    return r.aTAddress || r.atAddress || r.address || ""
  }, [result])

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", p: 2 }}>
      <Paper sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Typography variant="h5">Q-Lottery — Create &amp; Deploy</Typography>

          <form onSubmit={onCreate}>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Parameters</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Entry Window (minutes)"
                  value={sleepMinutes}
                  onChange={(e) => setSleepMinutes(Math.max(10, Math.min(43200, Math.round(Number(e.target.value) || 0))))}
                  helperText="How long the lottery accepts entries (10 to 43,200 minutes)."
                  inputProps={{ min: 10, max: 43200, step: 1 }}
                />
                <TextField
                  label="Minimum Entry (QORT)"
                  value={minimumQort}
                  onChange={(e) => setMinimumQort(Math.min(1000, Math.max(0.01, Number(e.target.value) || 0)))}
                  helperText="Exact amount users must send to enter. Multiple payments don’t increase odds."
                  inputProps={{ min: 0.01, max: 1000, step: 0.01 }}
                />
              </Stack>

              <Divider />

              <FormControlLabel
                control={<Switch checked={showAdvanced} onChange={(e) => setShowAdvanced(e.target.checked)} />}
                label="Advanced settings"
              />

              <Collapse in={showAdvanced}>
                <Stack spacing={2}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
                    <TextField label="Tags" value={tags} onChange={(e) => setTags(e.target.value)} />
                  </Stack>
                  <TextField
                    label="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    multiline minRows={2}
                    helperText="Tip: Keep the 'Send exactly X QORT...' warning for clarity."
                  />
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      label="Funding Amount (QORT)"
                      value={amount}
                      onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                    <TextField
                      label="Asset ID"
                      value={assetId}
                      onChange={(e) => setAssetId(Math.max(0, Number(e.target.value)))}
                      inputProps={{ min: 0, step: 1 }}
                    />
                    <TextField label="Type" value={type} disabled />
                  </Stack>
                </Stack>
              </Collapse>

              {error && <Banner kind="error">{error}</Banner>}

              <Stack direction="row" spacing={2}>
                <Button variant="contained" type="submit" disabled={createDisabled || busy}>
                  Create
                </Button>
                <Button variant="contained" onClick={onDeploy} disabled={deployDisabled || busy}>
                  Deploy
                </Button>
              </Stack>

              {creationBytes && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Creation Bytes</Typography>
                  <CopyField value={creationBytes} block />
                </Stack>
              )}

              {result && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Deploy Result</Typography>
                  {atAddress && <CopyField label="AT Address" value={atAddress} />}
                  <CopyField label="Raw Result" value={JSON.stringify(result, null, 2)} block />
                </Stack>
              )}
            </Stack>
          </form>

          <Divider sx={{ my: 2 }} />

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
            <div>
              <Typography variant="subtitle1">Active</Typography>
              <ActiveList />
            </div>
            <div>
              <Typography variant="subtitle1">History</Typography>
              <HistoryList />
            </div>
          </div>
        </Stack>
      </Paper>
    </Box>
  )
}
