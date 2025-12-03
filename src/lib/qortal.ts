// src/lib/qortal.ts
// Production wrapper: re-export global-based functions to avoid window.* differences.
// Prefer importing from 'src/lib/qortal/index', but this keeps older imports working.
export {
  deployAT,
  getUserAccount,
  getNodeInfo,
  waitForQortal,
  qortal,
  hasQortalRequest,
} from './qortal/index';

// Simple helper (optional)
export function inQortalHub(): boolean {
  try {
    /* @ts-ignore */ return typeof qortalRequest === 'function';
  } catch {
    return false;
  }
}
