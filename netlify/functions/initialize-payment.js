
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

    const { email, items } = JSON.parse(event.body || "{}");

    // Trusted product prices in Nigerian Naira
    const prices = {
      iphone: 1800000,
      macbook: 2400000,
      smartwatch: 350000,
      earpod: 250000,
      powerbank: 50000,
      ipad: 500000,
      speaker: 250000
    };

    // Validate customer email and product list
    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Array.isArray(items) ||
      items.length < 1 ||
      items.length > 8
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid order details." })
      };
    }

    let totalAmount = 0;
    const verifiedItems = [];
    const selectedProducts = new Set();

    for (const item of items) {
      const product = item.product;
      const quantity = Number(item.quantity);

      const price = prices[product];

      if (
        !price ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10 ||
        selectedProducts.has(product)
      ) {
        return {
          statusCode: 400,
          body: JSON.stringify({
            message: "One or more products or quantities are invalid."
          })
        };
      }

      selectedProducts.add(product);

      const subtotal = price * quantity;

      totalAmount += subtotal;

      verifiedItems.push({
        product_id: product,
        quantity: quantity,
        unit_price: price,
        subtotal: subtotal
      });
    }

    // Convert Naira to Kobo
    const amountInKobo = totalAmount * 100;

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email,
          amount: amountInKobo,
          currency: "NGN",
          callback_url: `${process.env.URL}/payment-success.html`,
          metadata: {
            items: verifiedItems,
            expected_amount_kobo: amountInKobo
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.status) {
      console.error("Paystack response:", result);

      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Could not start payment."
        })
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
    console.error("Payment initialization error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Payment initialization failed."
      })
    };
  }
};
