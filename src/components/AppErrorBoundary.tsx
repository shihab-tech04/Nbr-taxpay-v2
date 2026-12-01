import React from 'react';
import i18n from '../i18n/i18n';
import { AppButton } from '../design-system/buttons';
import { AppStateView } from '../design-system/feedback';

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  private handleReturnHome = () => {
    this.setState({ hasError: false });
    const base = import.meta.env?.BASE_URL || '/';
    window.location.assign(base === '/' ? '/' : `${base}#/`);
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isBn = i18n.language === 'bn';

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-14 px-6">
        <div className="max-w-xl mx-auto" data-testid="app-error-boundary">
          <AppStateView
            variant="error"
            title={isBn ? 'দুঃখিত, পাতাটি লোড করা যায়নি' : 'Something went wrong loading this view'}
            description={
              isBn
                ? 'অনুগ্রহ করে হোম পেজে ফিরে পুনরায় চেষ্টা করুন।'
                : 'Return to the Sohojkor Homepage to continue safely.'
            }
            action={
              <AppButton actionType="primary" onClick={this.handleReturnHome}>
                {isBn ? 'হোম পেজে ফিরুন' : 'Return to Homepage'}
              </AppButton>
            }
          />
        </div>
      </div>
    );
  }
}
