
const productList = document.getElementById("product-list");
const addProductButton = document.getElementById("add-product");
const totalDisplay = document.getElementById("total");
const orderForm = document.getElementById("order-form");
const orderMessage = document.getElementById("order-message");

emailjs.init({
    publicKey: "g1yrXAtwfan722zco"
});

// Format prices in Nigerian Naira
function formatPrice(amount) {
    return "₦" + amount.toLocaleString("en-NG");
}

// Get all product rows
function getProductRows() {
    return Array.from(
        productList.querySelectorAll("[data-product-row]")
    );
}

// Calculate individual and grand totals
function updateTotal() {
    let grandTotal = 0;

    getProductRows().forEach(function(row) {
        const productSelect = row.querySelector(".product-select");
        const quantityInput = row.querySelector(".product-quantity");
        const itemTotalDisplay = row.querySelector(".item-total");

        const selectedOption =
            productSelect.options[productSelect.selectedIndex];

        const price = Number(selectedOption.dataset.price || 0);
        const quantity = Number(quantityInput.value) || 0;

        const itemTotal = price * quantity;

        itemTotalDisplay.textContent = formatPrice(itemTotal);

        grandTotal += itemTotal;
    });

    totalDisplay.textContent = formatPrice(grandTotal);
}

// Add another product row
addProductButton.addEventListener("click", function() {
    const firstRow = getProductRows()[0];

    const newRow = firstRow.cloneNode(true);

    newRow.querySelector(".product-select").value = "";
    newRow.querySelector(".product-quantity").value = 1;
    newRow.querySelector(".item-total").textContent = "₦0";

    productList.appendChild(newRow);

    updateTotal();
});

// Handle product selection and quantity changes
productList.addEventListener("change", function(event) {
    if (
        event.target.classList.contains("product-select") ||
        event.target.classList.contains("product-quantity")
    ) {
        updateTotal();
    }
});

productList.addEventListener("input", function(event) {
    if (event.target.classList.contains("product-quantity")) {
        updateTotal();
    }
});

// Remove a product row
productList.addEventListener("click", function(event) {
    if (event.target.closest(".remove-product")) {
        const rows = getProductRows();

        if (rows.length === 1) {
            alert("At least one product row must remain.");
            return;
        }

        event.target.closest("[data-product-row]").remove();

        updateTotal();
    }
});

// Check selected products and calculate their totals
function collectOrderItems() {
    const rows = getProductRows();
    const items = [];
    const selectedProducts = new Set();

    for (const row of rows) {
        const productSelect = row.querySelector(".product-select");
        const quantityInput = row.querySelector(".product-quantity");

        const product = productSelect.value;
        const quantity = Number(quantityInput.value);

        if (!product) {
            alert("Please select a product in every product row.");
            return null;
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 10
        ) {
            alert("Each product quantity must be between 1 and 10.");
            return null;
        }

        if (selectedProducts.has(product)) {
            alert("Please select each product only once.");
            return null;
        }

        selectedProducts.add(product);

        const selectedOption =
            productSelect.options[productSelect.selectedIndex];

        const price = Number(selectedOption.dataset.price);

        if (!price || price <= 0) {
            alert("Please select a valid product.");
            return null;
        }

        items.push({
            product: product,
            name: selectedOption.text,
            quantity: quantity,
            price: price,
            subtotal: price * quantity
        });
    }

    return items;
}

// Submit order
orderForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const items = collectOrderItems();

    if (!items) {
        return;
    }

    const paymentMethod =
        document.querySelector('input[name="payment"]:checked')?.value;

    if (!paymentMethod) {
        alert("Please select a payment method.");
        return;
    }

    const grandTotal = items.reduce(function(total, item) {
        return total + item.subtotal;
    }, 0);

    const totalQuantity = items.reduce(function(total, item) {
        return total + item.quantity;
    }, 0);

    const productSummary = items.map(function(item) {
        return (
            item.name +
            " (x" + item.quantity + ") — " +
            formatPrice(item.subtotal)
        );
    }).join("\n");

    const templateParams = {
        fullname: document.getElementById("fullname").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        address: document.getElementById("address").value,
        delivery: document.getElementById("delivery").value,
        product: productSummary,
        quantity: totalQuantity,
        total: formatPrice(grandTotal),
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
                JSON.stringify({
                    ...templateParams,
                    items: items
                })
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
                        items: items.map(function(item) {
                            return {
                                product: item.product,
                                quantity: item.quantity
                            };
                        })
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.authorization_url) {
                throw new Error(
                    result.message || "Could not start Paystack checkout."
                );
            }

            window.location.href = result.authorization_url;

        } catch (error) {
            console.error("Payment Error:", error);

            sessionStorage.removeItem("gadgethubPendingOrder");

            orderMessage.textContent =
                "Unable to start payment. Please try again.";

            orderMessage.style.color = "red";
        }

        return;
    }

    // BANK TRANSFER AND PAY ON DELIVERY
    try {
        const response = await emailjs.send(
            "service_ia7hxwj",
            "template_zjmsxq8",
            templateParams
        );

        console.log("EmailJS Success:", response);

        orderMessage.textContent =
            "Thank you, " + templateParams.fullname +
            "! Your order has been sent successfully.";

        orderMessage.style.color = "green";

        orderForm.reset();

        // Keep only the first product row after resetting
        const rows = getProductRows();

        rows.slice(1).forEach(function(row) {
            row.remove();
        });

        updateTotal();

    } catch (error) {
        console.error("EmailJS Error:", error);

        orderMessage.textContent =
            "Sorry, your order could not be sent. Please try again.";

        orderMessage.style.color = "red";
    }
});

// Reset the order form
orderForm.addEventListener("reset", function() {
    orderMessage.textContent = "";

    setTimeout(function() {
        const rows = getProductRows();

        rows.slice(1).forEach(function(row) {
            row.remove();
        });

        updateTotal();
    }, 0);
});

// Display the initial total
updateTotal();