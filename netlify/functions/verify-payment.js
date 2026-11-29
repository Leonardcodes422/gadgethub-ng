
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
        body: JSON.stringify({ paid: false, message: "Missing reference" })
      };
    }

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

    const prices = {
      iphone: 1800000,
      macbook: 2400000,
      smartwatch: 350000,
      earpod: 250000,
      powerbank: 50000,
      ipad: 500000,
      speaker: 250000
    };

    const product = transaction.metadata?.product_id;
    const quantity = Number(transaction.metadata?.quantity);
    const price = prices[product];

    const expectedAmount = price * quantity * 100;

    if (
      transaction.status !== "success" ||
      transaction.currency !== "NGN" ||
      !price ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10 ||
      transaction.amount !== expectedAmount
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          paid: false,
          message: "Payment details do not match."
        })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        paid: true,
        reference: transaction.reference,
        amount: transaction.amount,
        product,
        quantity
      })
    };

  } catch (error) {
    console.error(error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        paid: false,
        message: "Payment verification failed."
      })
    };
  }
};
