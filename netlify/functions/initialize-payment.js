
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ message: "Method not allowed" })
    };
  }

  try {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("Paystack secret key is not configured.");
    }

    const { email, product, quantity } = JSON.parse(event.body || "{}");

    const prices = {
      "iPhone 17 Pro Max": 1800000,
      "MacBook Pro": 2400000,
      "Smartwatch": 350000,
      "Earpod": 250000,
      "Power Bank": 50000,
      "iPad": 500000,
      "Bluetooth Speaker": 250000
    };

    const price = prices[product];
    const qty = Number(quantity);

    if (
      !email ||
      !price ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 10
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid order details." })
      };
    }

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          amount: price * qty * 100,
          currency: "NGN"
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.status) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Could not start payment." })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        authorization_url: result.data.authorization_url,
        reference: result.data.reference
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Payment initialization failed." })
    };
  }
};
