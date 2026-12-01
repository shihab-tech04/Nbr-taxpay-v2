import React from 'react';
import { SharedPaymentChannelV1, type SharedPaymentChannelStepProps } from './SharedPaymentChannelV1';

export type { SharedPaymentChannelStepProps };

export const SharedPaymentChannelStep: React.FC<SharedPaymentChannelStepProps> = (props) => (
  <SharedPaymentChannelV1 {...props} />
);
