/**
 * Lightweight, real-equation 2D Canvas live physics preview renderers for all 15 AP CED units.
 * Runs inside the Homepage scroll cards so all 15 units animate from real equations
 * without exceeding browser WebGL context limits.
 */
export function renderUnitPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  previewType: string,
  t: number,
  accent: string,
  isDark: boolean,
): void {
  ctx.clearRect(0, 0, width, height);

  // Subtle calibrated background grid
  ctx.fillStyle = isDark ? '#0B1017' : '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.07)';
  ctx.lineWidth = 1;
  const step = 20;
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const fg = isDark ? '#E2E8F0' : '#0F172A';
  const muted = isDark ? '#64748B' : '#94A3B8';

  switch (previewType) {
    case 'kinematics': {
      // Exact 2D projectile parabola y = v0y*t - 0.5*g*t^2
      const period = 2.6;
      const tau = t % period;
      const vx = 82;
      const vy0 = 112;
      const g = 86;
      const x0 = 26;
      const y0 = height - 22;

      ctx.strokeStyle = accent;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let s = 0; s <= period; s += 0.05) {
        const px = x0 + vx * s;
        const py = y0 - (vy0 * s - 0.5 * g * s * s);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const px = x0 + vx * tau;
      const py = y0 - Math.max(0, vy0 * tau - 0.5 * g * tau * tau);
      const vy = vy0 - g * tau;

      // Velocity components
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + vx * 0.25, py - vy * 0.25);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dynamics': {
      // Block accelerating on incline with mg, F_n, f_k vectors
      const theta = 0.42;
      const xStart = 34;
      const yStart = height - 20;
      const len = width - 68;
      const xEnd = xStart + len * Math.cos(theta);
      const yEnd = yStart - len * Math.sin(theta);

      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart);
      ctx.lineTo(xEnd, yEnd);
      ctx.lineTo(xEnd, yStart);
      ctx.closePath();
      ctx.stroke();

      const u = ((t * 0.45) % 1);
      const s = 0.85 - 0.65 * u * u;
      const bx = xStart + len * s * Math.cos(theta);
      const by = yStart - len * s * Math.sin(theta) - 9;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-theta);
      ctx.fillStyle = accent;
      ctx.fillRect(-10, -8, 20, 16);
      ctx.restore();

      // Gravity vector mg
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + 28);
      ctx.stroke();

      // Normal vector F_n
      ctx.strokeStyle = '#34D399';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.sin(theta) * 26, by - Math.cos(theta) * 26);
      ctx.stroke();
      break;
    }

    case 'energy': {
      // Spring-mass oscillator exchanging K and U_s with live LOL bars
      const omega = 2.6;
      const disp = Math.cos(omega * t);
      const vel = -Math.sin(omega * t);
      const kFrac = vel * vel;
      const uFrac = disp * disp;

      const wallX = 24;
      const eqX = width * 0.46;
      const blockX = eqX + disp * 44;
      const cy = height * 0.56;

      // Coiled spring
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wallX, cy);
      const coils = 8;
      for (let i = 1; i <= coils; i++) {
        const sx = wallX + ((blockX - 12 - wallX) * i) / (coils + 1);
        const sy = cy + (i % 2 === 0 ? -9 : 9);
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(blockX - 12, cy);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.fillRect(blockX - 12, cy - 11, 24, 22);

      // Live K and U_s bars on right
      const barBase = height - 18;
      const maxH = height - 42;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(width - 56, barBase - kFrac * maxH, 14, kFrac * maxH);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(width - 34, barBase - uFrac * maxH, 14, uFrac * maxH);
      break;
    }

    case 'momentum': {
      // 1D Elastic collision of m1 = 1 kg and m2 = 2 kg conserving p and K
      const cy = height * 0.58;
      const cycle = t % 3.2;
      let x1: number;
      let x2: number;
      if (cycle < 1.3) {
        x1 = 26 + cycle * 70;
        x2 = 135;
      } else {
        const dt = cycle - 1.3;
        // v1f = (m1-m2)/(m1+m2)*v1i = -1/3 v1i; v2f = 2*m1/(m1+m2)*v1i = 2/3 v1i
        x1 = 117 - dt * (70 / 3);
        x2 = 135 + dt * ((140) / 3);
      }
      ctx.strokeStyle = muted;
      ctx.beginPath();
      ctx.moveTo(14, cy + 12);
      ctx.lineTo(width - 14, cy + 12);
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x1 - 11, cy - 10, 22, 20);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(x2 - 15, cy - 14, 30, 24);
      break;
    }

    case 'torque': {
      // Oscillating balanced torque beam with force arrows
      const cx = width / 2;
      const cy = height * 0.56;
      const angle = 0.24 * Math.sin(t * 2.1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = fg;
      ctx.fillRect(-72, -4, 144, 8);
      ctx.fillStyle = accent;
      ctx.fillRect(-62, -16, 16, 12);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(46, -16, 16, 12);
      ctx.restore();

      ctx.fillStyle = muted;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx - 10, cy + 24);
      ctx.lineTo(cx + 10, cy + 24);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'angular': {
      // Keplerian elliptical orbit conserving L = r * v_perp
      const cx = width * 0.42;
      const cy = height * 0.52;
      const a = 74;
      const e = 0.52;
      const b = a * Math.sqrt(1 - e * e);
      const focusOffset = a * e;

      ctx.strokeStyle = muted;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.ellipse(cx + focusOffset * 0.5, cy, a, b, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Solve Kepler's equation M = E - e sin E
      const M = (t * 1.4) % (Math.PI * 2);
      let E = M;
      for (let i = 0; i < 4; i++) E = M + e * Math.sin(E);
      const px = cx + focusOffset * 0.5 + a * Math.cos(E);
      const py = cy + b * Math.sin(E);

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(cx - focusOffset * 0.5, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'oscillations': {
      // Simple pendulum + live x(t) cosine trace
      const pivotX = 56;
      const pivotY = 18;
      const L = 74;
      const theta = 0.48 * Math.cos(t * 2.8);
      const bx = pivotX + L * Math.sin(theta);
      const by = pivotY + L * Math.cos(theta);

      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();

      // Sine trace on right
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 110; i++) {
        const px = 115 + i * 1.1;
        const py = height * 0.52 + 24 * Math.cos(t * 2.8 - i * 0.08);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }

    case 'fluids': {
      // Venturi pipe streamlines accelerating through constriction (A1 v1 = A2 v2)
      const cy = height * 0.52;
      const halfHeight = (x: number) => {
        const u = (x - width * 0.5) / 42;
        return 34 - 16 * Math.exp(-u * u);
      };
      ctx.strokeStyle = fg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 14; x <= width - 14; x += 4) {
        const y = cy - halfHeight(x);
        if (x === 14) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.beginPath();
      for (let x = 14; x <= width - 14; x += 4) {
        const y = cy + halfHeight(x);
        if (x === 14) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Flowing tracer particles
      ctx.fillStyle = accent;
      for (let lane = -1; lane <= 1; lane++) {
        for (let k = 0; k < 5; k++) {
          const phase = ((t * 0.55 + k * 0.2) % 1);
          const x = 18 + phase * (width - 36);
          const y = cy + lane * halfHeight(x) * 0.55;
          ctx.beginPath();
          ctx.arc(x, y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'thermo': {
      // Gas chamber with moving piston + kinetic molecules
      const pistonX = width * 0.56 + 22 * Math.sin(t * 1.8);
      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, width - 44, height - 44);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(pistonX, 24, 8, height - 48);

      ctx.fillStyle = accent;
      for (let i = 0; i < 12; i++) {
        const vx = 42 + (i % 4) * 19;
        const vy = 35 + ((i * 7) % 5) * 16;
        const boxW = Math.max(24, pistonX - 30);
        const boxH = height - 56;
        const px = 28 + Math.abs(((t * vx + i * 31) % (2 * boxW)) - boxW);
        const py = 28 + Math.abs(((t * vy + i * 19) % (2 * boxH)) - boxH);
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'electrostatics': {
      // Electric dipole field vector grid
      const q1 = { x: width * 0.34, y: height * 0.5, q: 1 };
      const q2 = { x: width * 0.66, y: height * 0.5, q: -1 };
      for (let gx = 20; gx < width; gx += 26) {
        for (let gy = 18; gy < height; gy += 24) {
          let ex = 0;
          let ey = 0;
          for (const c of [q1, q2]) {
            const dx = gx - c.x;
            const dy = gy - c.y;
            const r2 = dx * dx + dy * dy + 160;
            const r = Math.sqrt(r2);
            ex += (c.q * dx) / (r2 * r);
            ey += (c.q * dy) / (r2 * r);
          }
          const mag = Math.hypot(ex, ey) || 1;
          const nx = (ex / mag) * 8;
          const ny = (ey / mag) * 8;
          ctx.strokeStyle = isDark ? 'rgba(245,158,11,0.55)' : 'rgba(217,119,6,0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gx - nx * 0.5, gy - ny * 0.5);
          ctx.lineTo(gx + nx * 0.5, gy + ny * 0.5);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(q1.x, q1.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(q2.x, q2.y, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'circuits': {
      // RC charging/discharging exponential curve V(t) = E*(1 - e^-t/tau)
      ctx.strokeStyle = muted;
      ctx.beginPath();
      ctx.moveTo(24, 18);
      ctx.lineTo(24, height - 18);
      ctx.lineTo(width - 18, height - 18);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const span = width - 46;
      for (let i = 0; i <= span; i += 2) {
        const u = i / span;
        const v = u < 0.5 ? 1 - Math.exp(-u * 10) : Math.exp(-(u - 0.5) * 10);
        const y = height - 20 - v * (height - 46);
        if (i === 0) ctx.moveTo(26 + i, y);
        else ctx.lineTo(26 + i, y);
      }
      ctx.stroke();

      const cursorU = (t * 0.35) % 1;
      const cursorV =
        cursorU < 0.5 ? 1 - Math.exp(-cursorU * 10) : Math.exp(-(cursorU - 0.5) * 10);
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(26 + cursorU * span, height - 20 - cursorV * (height - 46), 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'magnetism': {
      // Charged particle undergoing Lorentz circular cyclotron motion in uniform B
      const cx = width * 0.5;
      const cy = height * 0.52;
      const r = 34;
      ctx.strokeStyle = isDark ? 'rgba(245,158,11,0.3)' : 'rgba(217,119,6,0.3)';
      for (let gx = 32; gx < width - 20; gx += 32) {
        for (let gy = 22; gy < height - 14; gy += 28) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = accent;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const a = t * 2.6;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      ctx.fillStyle = '#22D3EE';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'optics': {
      // Snell's Law refraction at glass interface n1=1.0 -> n2=1.52
      const midY = height * 0.52;
      const midX = width * 0.5;
      ctx.fillStyle = isDark ? 'rgba(56,189,248,0.12)' : 'rgba(2,132,199,0.12)';
      ctx.fillRect(0, midY, width, height - midY);

      ctx.strokeStyle = muted;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(midX, 10);
      ctx.lineTo(midX, height - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      const theta1 = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4));
      const theta2 = Math.asin(Math.sin(theta1) / 1.52);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(midX - Math.sin(theta1) * 70, midY - Math.cos(theta1) * 70);
      ctx.lineTo(midX, midY);
      ctx.lineTo(midX + Math.sin(theta2) * 70, midY + Math.cos(theta2) * 70);
      ctx.stroke();
      break;
    }

    case 'waves': {
      // 3rd harmonic standing wave y(x,t) = A sin(3πx/L) cos(ωt)
      const cy = height * 0.52;
      const margin = 20;
      const L = width - margin * 2;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= L; i += 2) {
        const y = cy + 28 * Math.sin((3 * Math.PI * i) / L) * Math.cos(t * 4.2);
        if (i === 0) ctx.moveTo(margin + i, y);
        else ctx.lineTo(margin + i, y);
      }
      ctx.stroke();
      break;
    }

    case 'modern':
    default: {
      // Bohr quantized shells + emitted photon wavepacket
      const cx = width * 0.42;
      const cy = height * 0.52;
      for (const r of [16, 30, 44]) {
        ctx.strokeStyle = muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const phase = t % 2.4;
      const shellR = phase < 1.2 ? 44 : 16;
      const ang = t * 3.0;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(cx + shellR * Math.cos(ang), cy + shellR * Math.sin(ang), 4, 0, Math.PI * 2);
      ctx.fill();

      if (phase >= 1.2) {
        const dt = phase - 1.2;
        const startX = cx + 22 + dt * 75;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 28; i++) {
          const px = startX + i;
          const py = cy + 6 * Math.sin(i * 0.65);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    }
  }
}
