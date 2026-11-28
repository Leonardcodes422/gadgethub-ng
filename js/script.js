
const productSelect = document.getElementById("product");
const quantityInput = document.getElementById("quantity");
const totalDisplay = document.getElementById("total");
const orderForm = document.querySelector("form");
const orderMessage = document.getElementById("order-message");

emailjs.init({
    publicKey: "g1yrXAtwfan722zco"
});

function updateTotal() {
    const selectedOption =
        productSelect.options[productSelect.selectedIndex];

    const price = Number(selectedOption.dataset.price);
    const quantity = Number(quantityInput.value);

    const total = price * quantity;

    totalDisplay.textContent = "₦" + total.toLocaleString();
}

productSelect.addEventListener("change", updateTotal);
quantityInput.addEventListener("input", updateTotal);

orderForm.addEventListener("submit", function(event) {
    event.preventDefault();

    if (!productSelect.value) {
        alert("Please select a product.");
        return;
    }

    if (Number(quantityInput.value) < 1) {
        alert("Please enter a valid quantity.");
        return;
    }

    const templateParams = {
        fullname: document.getElementById("fullname").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        address: document.getElementById("address").value,
        delivery: document.getElementById("delivery").value,
        product: productSelect.options[productSelect.selectedIndex].text,
        quantity: quantityInput.value,
        total: totalDisplay.textContent,
        payment: document.querySelector('input[name="payment"]:checked')?.value || "Not selected",
        notes: document.getElementById("notes").value
    };

    orderMessage.textContent = "Sending your order...";
    orderMessage.style.color = "blue";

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
        console.log("EmailJS Status:", error.status);
        console.log("EmailJS Details:", error.text);

        orderMessage.textContent =
            "Sorry, your order could not be sent. Please try again.";

        orderMessage.style.color = "red";
    });
});

orderForm.addEventListener("reset", function() {
    totalDisplay.textContent = "₦0";
    orderMessage.textContent = "";
});

