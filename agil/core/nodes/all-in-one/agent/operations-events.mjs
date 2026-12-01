// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
import { randomUUID } from 'node:crypto';

// Share only event identifiers with Core. Local stdout may include diagnostics
// needed by a host operator and is deliberately outside this transport.
const sharedEvents = new Map([
  ['agil node agent starting', 'node_started'],
  ['agil node starting', 'node_started'],
  ['node registered', 'node_registered'],
  ['enrollment attempt failed, retrying', 'node_enrollment_retry'],
  ['state file is unreadable, enrollment is required', 'node_state_unreadable'],
  ['state file is unreadable; a new enrollment is required', 'node_state_unreadable'],
  ['state file permissions were too open; reset to 0600', 'node_state_permissions'],
  ['could not verify/reset the state file permissions; check node.json is 0600', 'node_state_permissions'],
  ['heartbeat rejected', 'node_heartbeat_rejected'],
  ['heartbeat failed', 'node_heartbeat_failed'],
  ['single heartbeat failed', 'node_heartbeat_failed'],
  ['media processes running', 'node_media_started'],
  ['media processes failed to start', 'node_media_start_failed'],
  ['NODE_MEDIA_ENABLED=false: no LiveKit/coturn process will be supervised', 'node_media_disabled'],
  ['module command execution failed', 'node_module_command_failed'],
  ['node key rotation failed', 'node_key_rotation_failed'],
  ['shutting down', 'node_shutdown'],
]);

export function createOperationsEventQueue() {
  const pending = [];
  return {
    observe(message) {
      const code = sharedEvents.get(message);
      if (!code) return;
      pending.push({ id: randomUUID(), ts: Date.now(), code });
      if (pending.length > 96) pending.shift();
    },
    batch() { return pending.slice(0, 24); },
    ack(batch) {
      const ids = new Set(batch.map(({ id }) => id));
      for (let i = pending.length - 1; i >= 0; i--) {
        if (ids.has(pending[i].id)) pending.splice(i, 1);
      }
    },
  };
}
