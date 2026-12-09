import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppAlert } from './AppAlert';
import { AppSkeleton } from './AppSkeleton';
import { AppStateView } from './AppStateView';
import { AppToast } from './AppToast';
import { AppSegmentedTabs } from '../navigation';

test('AppAlert renders canonical alert surface with severity, role, and testid', () => {
  const html = renderToStaticMarkup(
    <AppAlert severity="warning" data-testid="canonical-alert-sample">
      Please review passenger passport details.
    </AppAlert>
  );
  assert.match(html, /data-testid="canonical-alert-sample"/);
  assert.match(html, /role="alert"/);
  assert.match(html, /MuiAlert-colorWarning/);
  assert.match(html, /Please review passenger passport details\./);
});

test('AppSegmentedTabs renders accessible tablist with aria-controls, disabled option, and selected state', () => {
  const html = renderToStaticMarkup(
    <AppSegmentedTabs<'BD' | 'Foreign'>
      value="Foreign"
      onChange={() => {}}
      ariaLabel="Passport nationality type"
      testId="segmented-tabs-sample"
      options={[
        { value: 'BD', id: 'tab-bd', ariaControls: 'panel-passport', label: 'Bangladeshi', disabled: true },
        { value: 'Foreign', id: 'tab-foreign', ariaControls: 'panel-passport', label: 'Foreign' },
      ]}
    />
  );
  assert.match(html, /data-testid="segmented-tabs-sample"/);
  assert.match(html, /role="tablist"/);
  assert.match(html, /aria-label="Passport nationality type"/);
  assert.match(html, /id="tab-bd"/);
  assert.match(html, /disabled=""/);
  assert.match(html, /aria-controls="panel-passport"/);
  assert.match(html, /id="tab-foreign"/);
  assert.match(html, /aria-selected="true"/);
});

test('AppSkeleton renders requested variant and count', () => {
  const html = renderToStaticMarkup(<AppSkeleton variant="table-row" count={4} />);
  assert.match(html, /aria-busy="true"/);
  const pulseMatches = html.match(/animate-pulse/g) ?? [];
  assert.equal(pulseMatches.length, 4);
});

test('AppStateView renders error with retry button and empty/success states', () => {
  const errorHtml = renderToStaticMarkup(
    <AppStateView
      variant="error"
      title="Failed to load"
      description="Network timeout"
      onRetry={() => {}}
      retryLabel="Retry Now"
    />
  );
  assert.match(errorHtml, /role="alert"/);
  assert.match(errorHtml, /Failed to load/);
  assert.match(errorHtml, /Network timeout/);
  assert.match(errorHtml, /Retry Now/);

  const emptyHtml = renderToStaticMarkup(
    <AppStateView variant="empty" title="No items" />
  );
  assert.match(emptyHtml, /role="status"/);
  assert.match(emptyHtml, /No items/);
});

test('AppToast renders open alert message and returns empty when closed', () => {
  const openHtml = renderToStaticMarkup(
    <AppToast open onClose={() => {}} message="Saved draft" severity="success" />
  );
  assert.match(openHtml, /Saved draft/);

  const closedHtml = renderToStaticMarkup(
    <AppToast open={false} onClose={() => {}} message="Hidden toast" />
  );
  assert.doesNotMatch(closedHtml, /Hidden toast/);
});
