import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AuthGate from '../auth/AuthGate.jsx';

describe('AuthGate', () => {
  it('shows only a calm message, never the app, when not connected', () => {
    render(
      <AuthGate>
        <p>secret room</p>
      </AuthGate>
    );
    expect(screen.queryByText('secret room')).toBeNull();
    expect(screen.getByText(/isn't connected to its safe place yet/)).toBeTruthy();
  });
});
