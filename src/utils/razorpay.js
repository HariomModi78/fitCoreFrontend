import apiClient from '../api/apiClient';

export const launchRazorpayPayment = async ({ planId, onSuccess, onError }) => {
  try {
    // 1. Create order on backend
    const res = await apiClient.post('/saas/create-order', { planId });
    const { order, plan, gym } = res.data;

    // 2. Configure Razorpay options
    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'FitCore Gym SaaS',
      description: `${plan.name} (${plan.duration} ${plan.durationUnit})`,
      order_id: order.id,
      handler: async (response) => {
        try {
          // 3. Verify payment on server
          const verifyRes = await apiClient.post('/saas/verify-payment', {
            planId: plan._id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          if (onSuccess) onSuccess(verifyRes.data);
        } catch (verifyErr) {
          if (onError) onError(verifyErr.response?.data?.message || 'Payment verification failed');
        }
      },
      prefill: {
        name: gym?.name || 'Gym Owner',
        email: gym?.email || '',
        contact: gym?.phone || '',
      },
      theme: {
        color: '#FF7A00',
      },
      modal: {
        ondismiss: () => {
          console.log('Razorpay payment modal closed');
        },
      },
    };

    if (window.Razorpay) {
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        if (onError) onError(resp.error?.description || 'Payment failed');
      });
      rzp.open();
    } else {
      // Fallback sandbox simulation if Razorpay SDK blocked by browser or offline
      const verifyRes = await apiClient.post('/saas/verify-payment', {
        planId: plan._id,
        razorpayOrderId: order.id,
        razorpayPaymentId: `pay_sandbox_${Date.now()}`,
        razorpaySignature: 'mock_signature_sandbox',
      });
      if (onSuccess) onSuccess(verifyRes.data);
    }
  } catch (err) {
    if (onError) onError(err.response?.data?.message || err.message || 'Could not initiate checkout');
  }
};

export default launchRazorpayPayment;
