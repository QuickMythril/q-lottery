// src/features/lottery/DeployLottery.tsx
import React, { useEffect, useMemo, useState } from "react"
import { Box, Button, Paper, Stack, TextField, Typography, Divider, Collapse, FormControlLabel, Switch } from "@mui/material"
import { Banner } from "../../components/Banner"
import { CopyField } from "../../components/CopyField"
import { buildLotteryDataBytes, toBase64 } from "../../lib/lottery/dataBytes"
import { createCreationBytes } from "../../lib/lottery/api"
import { deployAT } from "../../lib/lottery/wallet"
import { LOTTERY_CODE_BYTES, LOTTERY_CODE_BYTES_STATUS } from "../../lib/lottery/codeSource"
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
  useEffect(() => {
    setName(generateDefaultName(sleepMinutes))
  }, [sleepMinutes])
  useEffect(() => {
    setDescription(generateDescription(minimumQort))
    setTags(generateTags(minimumQort).join(", "))
  }, [minimumQort])

  const codeStatus = LOTTERY_CODE_BYTES_STATUS
  const createDisabled = codeStatus.source === "missing"
  const deployDisabled = createDisabled || !creationBytes

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResult(null)
    try {
      setBusy(true)
      if (!LOTTERY_CODE_BYTES) {
        throw new Error("Lottery code bytes are missing. Configure VITE_LOTTERY_CODE_BYTES_BASE64 or fallback in code.ts.")
      }
      const dataBytes = buildLotteryDataBytes({ sleepMinutes, minimumQort })
      const dataBytesBase64 = toBase64(dataBytes)
      const body = {
        ciyamAtVersion: 2,
        codeBytesBase64: LOTTERY_CODE_BYTES,
        dataBytesBase64,
        numCallStackPages: 0,
        numUserStackPages: 0,
        minActivationAmount: 0,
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
    setError(null)
    setResult(null)
    try {
      setBusy(true)
      if (!creationBytes) throw new Error("No creation bytes. Click Create first.")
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

          {codeStatus.source === "missing" && (
            <Banner kind="warn">
              Lottery code bytes are missing. Set <code>VITE_LOTTERY_CODE_BYTES_BASE64</code> or configure a fallback in <code>code.ts</code>.
              Create and Deploy are disabled.
            </Banner>
          )}
          {codeStatus.source === "fallback" && (
            <Banner kind="info">
              Using bundled fallback lottery code bytes. For production, prefer setting <code>VITE_LOTTERY_CODE_BYTES_BASE64</code>.
            </Banner>
          )}

          <form onSubmit={onCreate}>
            <Stack spacing={2}>
              <Typography variant="subtitle1">Parameters</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Entry window (minutes)"
                  type="number"
                  value={sleepMinutes}
                  onChange={(e) => setSleepMinutes(Math.max(10, Number(e.target.value)))}
                  inputProps={{ min: 10, max: 43200, step: 10 }}
                />
                <TextField
                  label="Minimum entry (QORT)"
                  type="number"
                  value={minimumQort}
                  onChange={(e) => setMinimumQort(Math.max(0.01, Number(e.target.value)))}
                  inputProps={{ min: 0.01, step: 0.01 }}
                />
              </Stack>

              <Divider />

              <FormControlLabel
                control={<Switch checked={showAdvanced} onChange={(e) => setShowAdvanced(e.target.checked)} />}
                label="Show advanced"
              />
              <Collapse in={showAdvanced}>
                <Stack spacing={2}>
                  <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
                  <TextField label="Tags" value={tags} onChange={(e) => setTags(e.target.value)} fullWidth />
                  <TextField label="Description" value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      label="Funding amount (QORT)"
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                    <TextField
                      label="Asset ID"
                      type="number"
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
                  <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", background: "#f6f8fa", padding: 8, borderRadius: 6 }}>
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </Stack>
              )}
            </Stack>
          </form>

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6">Discover (beta)</Typography>
          <Typography variant="body2">Active and historical lotteries fetched from your connected node.</Typography>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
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
