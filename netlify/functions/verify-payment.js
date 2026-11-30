
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      body: JSON.stringify({ message: "Method not allowed" })
    };
  }

  try {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("Secret key missing");
    }

    const reference = event.queryStringParameters?.reference;

    if (!reference) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          paid: false,
          message: "Missing reference"
        })
      };
    }

    // Ask Paystack to verify the transaction
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.status) {
      throw new Error("Could not verify transaction");
    }

    const transaction = result.data;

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

    const metadata = transaction.metadata || {};
    const items = metadata.items;
    const selectedProducts = new Set();

    // Validate the items stored in Paystack transaction metadata
    if (
      !Array.isArray(items) ||
      items.length < 1 ||
      items.length > 8
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          paid: false,
          message: "Invalid payment order details."
        })
      };
    }

    let expectedTotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const product = item.product_id;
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
            paid: false,
            message: "Invalid product or quantity."
          })
        };
      }

      selectedProducts.add(product);

      const subtotal = price * quantity;

      expectedTotal += subtotal;

      verifiedItems.push({
        product: product,
        quantity: quantity,
        price: price,
        subtotal: subtotal
      });
    }

    const expectedAmountKobo = expectedTotal * 100;

    // Confirm that Paystack metadata and transaction amount agree
    if (
      Number(metadata.expected_amount_kobo) !== expectedAmountKobo ||
      transaction.status !== "success" ||
      transaction.currency !== "NGN" ||
      transaction.amount !== expectedAmountKobo
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          paid: false,
          message: "Payment details do not match."
        })
      };
    }

    // Payment verified successfully
    return {
      statusCode: 200,
      body: JSON.stringify({
        paid: true,
        reference: transaction.reference,
        amount: transaction.amount,
        items: verifiedItems
      })
    };

  } catch (error) {
    console.error("Payment verification error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        paid: false,
        message: "Payment verification failed."
      })
    };
  }
};
