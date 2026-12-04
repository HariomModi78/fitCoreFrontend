import apiClient from '../api/apiClient';

let razorpayScriptPromise = null;

const loadRazorpayScript = () => {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
};

export const launchRazorpayPayment = async ({
  planId,
  couponCode = null,
  attemptId = null,
  onSuccess,
  onError,
  onDismiss,
}) => {
  try {
    // 1. Create order on backend
    const res = await apiClient.post('/saas/create-order', {
      planId,
      couponCode: couponCode || undefined,
      attemptId: attemptId || undefined,
    });
    const { order, plan, gym, couponCode: appliedCouponCode } = res.data;

    // 1b. Handle 100% discount coupon (₹0 payable)
    if (order?.isFreeOrder) {
      const verifyRes = await apiClient.post('/saas/verify-payment', {
        planId: plan._id,
        couponCode: appliedCouponCode || couponCode || undefined,
        attemptId: attemptId || undefined,
        isFreeOrder: true,
        razorpayOrderId: order.id,
        razorpayPaymentId: `free_coupon_${Date.now()}`,
        razorpaySignature: 'coupon_free_verified',
      });
      if (onSuccess) onSuccess(verifyRes.data || verifyRes);
      return;
    }

    const isMockSandbox =
      order.isSandbox ||
      !order.keyId ||
      order.keyId.includes('sandbox') ||
      order.keyId.includes('placeholder');

    // 2. Configure Razorpay options
    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'FitCore Gym SaaS',
      description: `${plan.name} (${plan.duration} ${plan.durationUnit})`,
      order_id: order.id,
      handler: async (response) => {
        let resultData = null;
        try {
          // 3. Verify payment on server
          const verifyRes = await apiClient.post('/saas/verify-payment', {
            planId: plan._id,
            couponCode: appliedCouponCode || couponCode || undefined,
            attemptId: attemptId || undefined,
            gymId: gym?._id || localStorage.getItem('fitcore_gym_id'),
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resultData = verifyRes.data || verifyRes;
        } catch (verifyErr) {
          const errMsg =
            verifyErr.response?.data?.message ||
            verifyErr.message ||
            'Payment verification failed';
          if (onError) onError(errMsg);
          return;
        }

        if (onSuccess) {
          try {
            onSuccess(resultData);
          } catch (callbackErr) {
            console.error('Error executing onSuccess callback:', callbackErr);
          }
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
          if (attemptId) {
            apiClient
              .patch(`/saas/checkout-attempt/${attemptId}`, { status: 'payment_abandoned' })
              .catch(() => {});
          }
          if (onDismiss) onDismiss();
        },
      },
    };

    if (!isMockSandbox) {
      await loadRazorpayScript();
    }

    if (!isMockSandbox && window.Razorpay) {
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        if (attemptId) {
          apiClient
            .patch(`/saas/checkout-attempt/${attemptId}`, {
              status: 'payment_failed',
              failureReason: resp.error?.description || 'Payment failed',
            })
            .catch(() => {});
        }
        if (onError) onError(resp.error?.description || 'Payment failed');
      });
      rzp.open();
    } else {
      // Sandbox Mode: Fast, reliable simulated test checkout
      console.log('[Razorpay Sandbox Mode]: Processing simulated test checkout for', plan.name);
      const verifyRes = await apiClient.post('/saas/verify-payment', {
        planId: plan._id,
        couponCode: appliedCouponCode || couponCode || undefined,
        attemptId: attemptId || undefined,
        razorpayOrderId: order.id,
        razorpayPaymentId: `pay_test_${Date.now()}`,
        razorpaySignature: 'mock_signature_sandbox',
      });
      if (onSuccess) onSuccess(verifyRes.data);
    }
  } catch (err) {
    if (onError) onError(err.response?.data?.message || err.message || 'Could not initiate checkout');
  }
};

export default launchRazorpayPayment;
