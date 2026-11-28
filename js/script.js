const productSelect = document.getElementById("product");
const quantityInput = document.getElementById("quantity");
const totalDisplay = document.getElementById("total");
const orderForm = document.querySelector("form");
const orderMessage = document.getElementById("order-message");

function updateTotal() {
  const selectedOption = productSelect.options[productSelect.selectedIndex];
  const price = Number(selectedOption.dataset.price);
  const quantity = Number(quantityInput.value);
  const total = price * quantity;
  totalDisplay.textContent = "₦" + total.toLocaleString();
}

productSelect.addEventListener("change", updateTotal);
quantityInput.addEventListener("input", updateTotal);

orderForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const name = document.getElementById("fullname").value;
  orderForm.reset();
  orderMessage.textContent =
    "Thank you, " + name + "! Your order has been received. " +
    "A confirmation will be sent to your email.";
});

orderForm.addEventListener("reset", function () {
  totalDisplay.textContent = "₦0";
  orderMessage.textContent = "";
});
