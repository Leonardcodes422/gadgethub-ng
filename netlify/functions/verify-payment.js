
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
      throw new Error("Paystack secret key is not configured.");
    }

    const reference = event.queryStringParameters?.reference;

    if (!reference) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing payment reference." })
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

    if (
      !response.ok ||
      !result.status ||
      result.data.status !== "success" ||
      result.data.currency !== "NGN"
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ paid: false, message: "Payment not verified." })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        paid: true,
        reference: result.data.reference,
        amount: result.data.amount
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ paid: false, message: "Verification failed." })
    };
  }
};
