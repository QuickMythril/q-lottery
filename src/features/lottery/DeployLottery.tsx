// src/features/lottery/DeployLottery.tsx
import { useState } from "react";
import { Box, Button, Paper, Stack, TextField, Typography, Alert, Divider, Collapse, FormControlLabel, Switch } from "@mui/material";
import { buildLotteryDataBytes, toBase64 } from "../../lib/lottery/dataBytes";
import { LOTTERY_CODE_BYTES_BASE64 } from "../../lib/lottery/code";
import { createCreationBytes } from "../../lib/lottery/api";
import { deployAT } from "../../lib/lottery/wallet";

export default function DeployLottery() {
  const [sleepMinutes, setSleepMinutes] = useState<number>(1440);
  const [minimumQort, setMinimumQort] = useState<number>(2.5);

  // Sensible defaults for DEPLOY_AT
  const [name, setName] = useState<string>("Q-Lottery 24h");
  const [description, setDescription] = useState<string>("Lottery with 2.5 QORT min, 24h window. Winner chosen via distance-to-hash after cutoff.");
  const [tags, setTags] = useState<string>("q-lottery, lottery, at");
  const [amount, setAmount] = useState<number>(0.2);
  const [assetId, setAssetId] = useState<number>(0);
  const [type, setType] = useState<string>("lottery");

  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [creationBytes, setCreationBytes] = useState<string>("");

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      setBusy(true);
      // 1) Build data bytes
      const dataBytes = buildLotteryDataBytes({ sleepMinutes, minimumQort });
      const dataBytesBase64 = toBase64(dataBytes);

      if (!LOTTERY_CODE_BYTES_BASE64 || LOTTERY_CODE_BYTES_BASE64.startsWith("REPLACE_")) {
        throw new Error("LOTTERY_CODE_BYTES_BASE64 is not set. Replace the placeholder in src/lib/lottery/code.ts.");
      }

      // 2) Ask node/helper for creation bytes
      const creation = await createCreationBytes({
        ciyamAtVersion: 2,
        codeBytesBase64: LOTTERY_CODE_BYTES_BASE64,
        dataBytesBase64,
        numCallStackPages: 0,
        numUserStackPages: 0,
        minActivationAmount: 0,
      });
      setCreationBytes(creation);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  async function onDeploy() {
    try {
      setBusy(true);
      setError(null);
      const resp = await deployAT({
        creationBytes,
        name,
        description,
        tags,
        amount,
        assetId,
        type,
      });
      setResult(resp);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Paper sx={{ p: 3, maxWidth: 720, mx: "auto", mt: 2 }}>
      <Typography variant="h6" gutterBottom>Deploy Lottery</Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Fill the form and click <b>Create</b> to produce <i>creationBytes</i>, then <b>Deploy</b> to submit via your wallet.
      </Typography>
      <Box component="form" onSubmit={onCreate}>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              type="number"
              label="Entry window (minutes)"
              helperText="Recommended: 1440 (24h). 10–43200 allowed."
              value={sleepMinutes}
              onChange={(e) => setSleepMinutes(parseInt(e.target.value || "0", 10))}
              inputProps={{ min: 10, max: 43200 }}
              required
              fullWidth
            />
            <TextField
              type="number"
              label="Minimum entry (QORT)"
              helperText="0.01–1000 QORT (8 dp)"
              value={minimumQort}
              onChange={(e) => setMinimumQort(parseFloat(e.target.value || "0"))}
              inputProps={{ step: 0.01, min: 0.01, max: 1000 }}
              required
              fullWidth
            />
          </Stack>

          <FormControlLabel
            control={<Switch checked={showAdvanced} onChange={(e)=>setShowAdvanced(e.target.checked)} />}
            label="Advanced settings (name, tags, amount, etc.)"
          />

          <Collapse in={showAdvanced}>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Name"
                  value={name}
                  onChange={(e)=>setName(e.target.value)}
                  inputProps={{ maxLength: 200 }}
                  fullWidth required
                />
                <TextField
                  label="Tags (comma-separated)"
                  value={tags}
                  onChange={(e)=>setTags(e.target.value)}
                  inputProps={{ maxLength: 200 }}
                  fullWidth required
                />
              </Stack>
              <TextField
                label="Description"
                value={description}
                onChange={(e)=>setDescription(e.target.value)}
                inputProps={{ maxLength: 2000 }}
                fullWidth required multiline rows={2}
              />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  type="number"
                  label="Fund amount (QORT)"
                  helperText="Funds the AT on creation (commonly 0.2 QORT)."
                  value={amount}
                  onChange={(e)=>setAmount(parseFloat(e.target.value || "0"))}
                  inputProps={{ step: 0.01, min: 0 }}
                  fullWidth required
                />
                <TextField
                  type="number"
                  label="Asset ID"
                  helperText="0 = QORT"
                  value={assetId}
                  onChange={(e)=>setAssetId(parseInt(e.target.value || "0", 10))}
                  fullWidth required
                />
                <TextField
                  label="Type"
                  helperText="Canonical: 'lottery'"
                  value={type}
                  onChange={(e)=>setType(e.target.value)}
                  inputProps={{ maxLength: 200 }}
                  fullWidth required
                />
              </Stack>
            </Stack>
          </Collapse>

          <Stack direction="row" spacing={2}>
            <Button type="submit" variant="contained" disabled={busy}>Create</Button>
            <Button variant="outlined" onClick={onDeploy} disabled={!creationBytes || busy}>Deploy</Button>
          </Stack>

          {creationBytes && (
            <Alert severity="success" sx={{ wordBreak: "break-all" }}>
              <strong>creationBytes</strong>: {creationBytes.slice(0, 140)}{creationBytes.length>140?"…":""}
            </Alert>
          )}

          {result && (
            <Alert severity="info" sx={{ whiteSpace: "pre-wrap" }}>
              {typeof result === "string" ? result : JSON.stringify(result, null, 2)}
            </Alert>
          )}

          {error && <Alert severity="error">{error}</Alert>}
          <Divider />
          <Typography variant="caption" color="text.secondary">
            Create endpoint: <code>VITE_AT_CREATE_URL</code> (default <code>/at/create</code>) — accepts <code>text/plain</code> or JSON.
          </Typography>
        </Stack>
      </Box>
    </Paper>
  );
}
