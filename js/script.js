
const productSelect = document.getElementById("product");
const quantityInput = document.getElementById("quantity");
const totalDisplay = document.getElementById("total");
const orderForm = document.getElementById("order-form");
const orderMessage = document.getElementById("order-message");

emailjs.init({
    publicKey: "g1yrXAtwfan722zco"
});

function updateTotal() {
    const selectedOption =
        productSelect.options[productSelect.selectedIndex];

    const price = Number(selectedOption.dataset.price);
    const quantity = Number(quantityInput.value);

    totalDisplay.textContent =
        "₦" + (price * quantity).toLocaleString();
}

productSelect.addEventListener("change", updateTotal);
quantityInput.addEventListener("input", updateTotal);

orderForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!productSelect.value) {
        alert("Please select a product.");
        return;
    }

    const quantity = Number(quantityInput.value);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        alert("Please enter a quantity between 1 and 10.");
        return;
    }

    const paymentMethod =
        document.querySelector('input[name="payment"]:checked')?.value;

    if (!paymentMethod) {
        alert("Please select a payment method.");
        return;
    }

    const templateParams = {
        fullname: document.getElementById("fullname").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        address: document.getElementById("address").value,
        delivery: document.getElementById("delivery").value,
        product: productSelect.options[productSelect.selectedIndex].text,
        quantity: quantity,
        total: totalDisplay.textContent,
        payment: paymentMethod,
        notes: document.getElementById("notes").value
    };

    orderMessage.textContent = "Processing your order...";
    orderMessage.style.color = "blue";

    // CARD PAYMENT THROUGH PAYSTACK
    if (paymentMethod === "card") {
        try {
            sessionStorage.setItem(
                "gadgethubPendingOrder",
                JSON.stringify(templateParams)
            );

            const response = await fetch(
                "/.netlify/functions/initialize-payment",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: templateParams.email,
                        product: productSelect.value,
                        quantity: quantity
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.authorization_url) {
                throw new Error("Could not start Paystack checkout.");
            }

            window.location.href = result.authorization_url;

        } catch (error) {
            console.error(error);

            sessionStorage.removeItem("gadgethubPendingOrder");

            orderMessage.textContent =
                "Unable to start payment. Please try again.";

            orderMessage.style.color = "red";
        }

        return;
    }

    // BANK TRANSFER AND PAY ON DELIVERY
    emailjs.send(
        "service_ia7hxwj",
        "template_zjmsxq8",
        templateParams
    )
    .then(function(response) {
        console.log("EmailJS Success:", response);

        orderMessage.textContent =
            "Thank you, " + templateParams.fullname +
            "! Your order has been sent successfully.";

        orderMessage.style.color = "green";

        orderForm.reset();
        updateTotal();
    })
    .catch(function(error) {
        console.error("EmailJS Error:", error);

        orderMessage.textContent =
            "Sorry, your order could not be sent. Please try again.";

        orderMessage.style.color = "red";
    });
});

orderForm.addEventListener("reset", function() {
    totalDisplay.textContent = "₦0";
    orderMessage.textContent = "";
});
