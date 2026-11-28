
import { auth, db } from "./firebase.js";

import {
    collection,
    addDoc,
    getDocs,
    serverTimestamp,
    doc,
    updateDoc,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";


// ======================================
// HTML ELEMENTS
// ======================================

const marketplace = document.getElementById("marketplaceContent");
const loadingMessage = document.getElementById("pageLoading");
const userName = document.getElementById("userName");
const logoutBtn = document.getElementById("logoutBtn");

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("productSearch");
const categoryButtons = document.querySelectorAll(".category-btn");

const addProductForm = document.getElementById("addProductForm");
const showAddFormBtn = document.getElementById("showAddFormBtn");
const productMessage = document.getElementById("productMessage");

const mySpaceBtn = document.getElementById("mySpaceBtn");
const backToMarketBtn = document.getElementById("backToMarketBtn");
const marketBrowse = document.getElementById("marketBrowse");
const mySpaceSection = document.getElementById("mySpaceSection");


// ======================================
// SAMPLE PRODUCTS
// ======================================

const demoProducts = [
    {
        id: 1,
        name: "JBL Wireless Headphones",
        category: "Tech",
        price: 3200,
        condition: "Good",
        seller: "Riya Sharma"
    },
    {
        id: 2,
        name: "Engineering Mathematics",
        category: "Books",
        price: 450,
        condition: "Like New",
        seller: "Kabir"
    },
    {
        id: 3,
        name: "Campus Backpack",
        category: "Campus Gear",
        price: 800,
        condition: "Good",
        seller: "Aarav"
    },
    {
        id: 4,
        name: "Study Table Lamp",
        category: "Hostel Essentials",
        price: 350,
        condition: "Like New",
        seller: "Meera"
    }
];

let products = [...demoProducts];
let selectedCategory = "All";


// ======================================
// DISPLAY PRODUCTS
// ======================================

function displayProducts(productList) {

    productGrid.innerHTML = "";

    if (productList.length === 0) {
        productGrid.textContent = "No products found.";
        return;
    }

    productList.forEach(function(product) {

        const card = document.createElement("div");
        card.className = "product-card";

        const photo = document.createElement("div");
        photo.className = "product-photo";

        const photoLabel = document.createElement("span");
        photoLabel.textContent = "PHOTO COMING SOON";

        photo.appendChild(photoLabel);

        const details = document.createElement("div");
        details.className = "product-details";

        const category = document.createElement("p");
        category.className = "product-category";
        category.textContent = product.category;

        const name = document.createElement("h3");
        name.textContent = product.name;

        const condition = document.createElement("p");
        condition.className = "product-condition";
        condition.textContent = product.condition;

        const bottom = document.createElement("div");
        bottom.className = "product-bottom";

        const price = document.createElement("h4");
        price.textContent =
            "₹" + Number(product.price).toLocaleString("en-IN");

        const seller = document.createElement("span");
        seller.textContent = product.seller;

        bottom.appendChild(price);
        bottom.appendChild(seller);

        details.appendChild(category);
        details.appendChild(name);
        details.appendChild(condition);
        details.appendChild(bottom);

        card.appendChild(photo);
        card.appendChild(details);


        // ACTIONS ONLY FOR REAL FIRESTORE PRODUCTS

        if (product.sellerId && typeof product.id === "string") {

            const actions = document.createElement("div");
            actions.className = "product-actions";

            if (product.status === "Sold" ||
                product.status === "Exchanged") {

                const status = document.createElement("span");
                status.textContent = product.status.toUpperCase();
                actions.appendChild(status);

            }

            else if (product.sellerId === auth.currentUser.uid) {

                const ownLabel = document.createElement("span");
                ownLabel.textContent = "YOUR LISTING";
                actions.appendChild(ownLabel);

            }

            else {

                const buyButton = document.createElement("button");
                buyButton.className = "buy-btn";
                buyButton.textContent = "Buy Now";

                buyButton.addEventListener("click", function() {
                    buyProduct(product);
                });


                const offerButton = document.createElement("button");
                offerButton.textContent = "Make Offer";

                offerButton.addEventListener("click", function() {
                    makeOffer(product);
                });


                const exchangeButton = document.createElement("button");
                exchangeButton.textContent = "Exchange";

                exchangeButton.addEventListener("click", function() {
                    requestExchange(product);
                });


                actions.appendChild(buyButton);
                actions.appendChild(offerButton);
                actions.appendChild(exchangeButton);

            }

            card.appendChild(actions);

        }

        productGrid.appendChild(card);

    });

}


// ======================================
// LOAD PRODUCTS FROM FIRESTORE
// ======================================

function loadProducts() {

    getDocs(collection(db, "products"))

        .then(function(snapshot) {

            const savedProducts = [];

            snapshot.forEach(function(document) {

                savedProducts.push({
                    id: document.id,
                    ...document.data()
                });

            });

            products = [...savedProducts, ...demoProducts];

            filterProducts();

        })

        .catch(function(error) {

            console.log("Product loading error:", error);

            products = [...demoProducts];
            filterProducts();

        });

}


// ======================================
// SEARCH AND CATEGORY FILTERS
// ======================================

function filterProducts() {

    const searchText = searchInput.value.toLowerCase();

    const filteredProducts = products.filter(function(product) {

        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const matchesSearch =
            product.name.toLowerCase().includes(searchText) ||
            product.category.toLowerCase().includes(searchText);

        return matchesCategory && matchesSearch;

    });

    displayProducts(filteredProducts);

}


categoryButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        categoryButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        filterProducts();

    });

});

searchInput.addEventListener("input", filterProducts);


// ======================================
// ADD PRODUCT
// ======================================

if (showAddFormBtn && addProductForm) {

    showAddFormBtn.addEventListener("click", function() {

        addProductForm.hidden = !addProductForm.hidden;

        showAddFormBtn.textContent = addProductForm.hidden
            ? "+ List an Item"
            : "Close Form";

    });

}


addProductForm.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!addProductForm.checkValidity()) {
        addProductForm.reportValidity();
        return;
    }

    const user = auth.currentUser;

    if (!user) {
        window.location.replace("login.html");
        return;
    }

    const productData = {

        name: document.getElementById("productName").value.trim(),

        description: document.getElementById("productDescription").value.trim(),

        price: Number(document.getElementById("productPrice").value),

        category: document.getElementById("productCategory").value,

        condition: document.getElementById("productCondition").value,

        seller: user.displayName || user.email,

        sellerId: user.uid,

        status: "Available",

        createdAt: serverTimestamp()

    };

    if (!productData.name ||
        !productData.description ||
        !Number.isFinite(productData.price) ||
        productData.price <= 0) {

        productMessage.textContent = "Please enter valid details.";
        productMessage.className = "form-message error";
        return;

    }

    addDoc(collection(db, "products"), productData)

        .then(function(documentReference) {

            products.unshift({
                id: documentReference.id,
                ...productData
            });

            filterProducts();

            addProductForm.reset();
            addProductForm.hidden = true;

            showAddFormBtn.textContent = "+ List an Item";

            productMessage.textContent =
                "Product listed successfully!";

            productMessage.className = "form-message success";

        })

        .catch(function(error) {

            console.log(error);

            productMessage.textContent =
                "Unable to list product.";

            productMessage.className = "form-message error";

        });

});


// ======================================
// BUY PRODUCT
// ======================================

function buyProduct(product) {

    const user = auth.currentUser;

    if (!user) return;

    if (product.sellerId === user.uid) {
        alert("You cannot buy your own product!");
        return;
    }

    if (product.status !== "Available") {
        alert("This product is no longer available.");
        return;
    }

    const confirmation = confirm(
        "Do you want to buy " + product.name + "?"
    );

    if (!confirmation) return;

    updateDoc(doc(db, "products", product.id), {

        status: "Sold",
        buyerId: user.uid,
        soldAt: serverTimestamp()

    })

    .then(function() {

        product.status = "Sold";
        product.buyerId = user.uid;

        filterProducts();

        alert("Purchase successful!");

    })

    .catch(function(error) {

        console.log(error);
        alert("Purchase failed. Please try again.");

    });

}


// ======================================
// BARGAIN / MAKE AN OFFER
// ======================================

function makeOffer(product) {

    const user = auth.currentUser;

    if (!user || product.sellerId === user.uid) {
        return;
    }

    const amount = Number(prompt(
        "Listed price: ₹" + product.price +
        "\nEnter your offer:"
    ));

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid offer.");
        return;
    }

    const offerData = {

        productId: product.id,
        productName: product.name,

        sellerId: product.sellerId,
        sellerName: product.seller,

        buyerId: user.uid,
        buyerName: user.displayName || user.email,

        offeredPrice: amount,

        status: "Pending",
        createdAt: serverTimestamp()

    };

    addDoc(collection(db, "offers"), offerData)

        .then(function() {
            alert("Your offer has been sent to the seller!");
        })

        .catch(function(error) {
            console.log(error);
            alert("Unable to send offer.");
        });

}


// ======================================
// BARTER / EXCHANGE
// ======================================

function requestExchange(product) {

    const user = auth.currentUser;

    if (!user || product.sellerId === user.uid) {
        return;
    }

    const ownProducts = products.filter(function(item) {

        return typeof item.id === "string" &&
            item.sellerId === user.uid &&
            item.status === "Available";

    });

    if (ownProducts.length === 0) {

        alert("List a product first to request an exchange.");
        return;

    }

    const itemList = ownProducts.map(function(item, index) {

        return (index + 1) + ". " + item.name;

    }).join("\n");

    const choice = Number(prompt(
        "Choose your product to exchange:\n\n" + itemList +
        "\n\nEnter the item number:"
    ));

    const offeredProduct = ownProducts[choice - 1];

    if (!Number.isInteger(choice) || !offeredProduct) {

        alert("Invalid selection.");
        return;

    }

    if (offeredProduct.id === product.id) {
        alert("You cannot exchange a product with itself.");
        return;
    }

    const exchangeData = {

        targetProductId: product.id,
        targetProductName: product.name,
        targetSellerId: product.sellerId,

        offeredProductId: offeredProduct.id,
        offeredProductName: offeredProduct.name,

        requesterId: user.uid,
        requesterName: user.displayName || user.email,

        status: "Pending",
        createdAt: serverTimestamp()

    };

    addDoc(collection(db, "exchanges"), exchangeData)

        .then(function() {
            alert("Your exchange request has been sent!");
        })

        .catch(function(error) {
            console.log(error);
            alert("Unable to send exchange request.");
        });

}


// ======================================
// DASHBOARD CARD HELPER
// ======================================

function addDashboardCard(container, title, detail, status, buttons) {

    const card = document.createElement("div");
    card.className = "dashboard-item";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const description = document.createElement("p");
    description.textContent = detail;

    const statusText = document.createElement("span");
    statusText.className = "dashboard-status";
    statusText.textContent = status;

    card.appendChild(heading);
    card.appendChild(description);
    card.appendChild(statusText);


    if (buttons && buttons.length > 0) {

        const actions = document.createElement("div");
        actions.className = "request-actions";

        buttons.forEach(function(item) {

            const button = document.createElement("button");

            button.textContent = item.label;

            if (item.label === "Accept") {
                button.className = "accept-btn";
            }

            button.addEventListener("click", item.action);

            actions.appendChild(button);

        });

        card.appendChild(actions);

    }

    container.appendChild(card);

}


// ======================================
// ACCEPT OR REJECT BARGAIN
// ======================================

function respondToOffer(offer, decision) {

    const offerRef = doc(db, "offers", offer.id);

    function updateOffer() {

        return updateDoc(offerRef, {
            status: decision,
            respondedAt: serverTimestamp()
        });

    }

    let action;

    if (decision === "Accepted") {

        action = updateDoc(
            doc(db, "products", offer.productId),
            {
                status: "Sold",
                buyerId: offer.buyerId,
                soldAt: serverTimestamp()
            }
        ).then(updateOffer);

    } else {

        action = updateOffer();

    }

    action

        .then(function() {

            alert("Offer " + decision.toLowerCase() + "!");

            loadProducts();
            loadMySpace();

        })

        .catch(function(error) {

            console.log(error);
            alert("Unable to update offer. Check Firestore rules.");

        });

}


// ======================================
// ACCEPT OR REJECT EXCHANGE
// ======================================

function respondToExchange(exchange, decision) {

    const exchangeRef = doc(db, "exchanges", exchange.id);

    function updateExchange() {

        return updateDoc(exchangeRef, {
            status: decision,
            respondedAt: serverTimestamp()
        });

    }

    let action;

    if (decision === "Accepted") {

        action = updateDoc(
            doc(db, "products", exchange.targetProductId),
            {
                status: "Exchanged",
                buyerId: exchange.requesterId,
                exchangedAt: serverTimestamp()
            }
        ).then(updateExchange);

    } else {

        action = updateExchange();

    }

    action

        .then(function() {

            alert("Exchange request " + decision.toLowerCase() + "!");

            loadProducts();
            loadMySpace();

        })

        .catch(function(error) {

            console.log(error);
            alert("Unable to update exchange. Check Firestore rules.");

        });

}


// ======================================
// MY SPACE DASHBOARD
// ======================================

function getList(snapshot) {

    const list = [];

    snapshot.forEach(function(document) {

        list.push({
            id: document.id,
            ...document.data()
        });

    });

    return list;

}


function loadMySpace() {

    const user = auth.currentUser;

    if (!user) return;

    Promise.all([

        getDocs(query(
            collection(db, "products"),
            where("sellerId", "==", user.uid)
        )),

        getDocs(query(
            collection(db, "products"),
            where("buyerId", "==", user.uid)
        )),

        getDocs(query(
            collection(db, "offers"),
            where("sellerId", "==", user.uid)
        )),

        getDocs(query(
            collection(db, "offers"),
            where("buyerId", "==", user.uid)
        )),

        getDocs(query(
            collection(db, "exchanges"),
            where("targetSellerId", "==", user.uid)
        )),

        getDocs(query(
            collection(db, "exchanges"),
            where("requesterId", "==", user.uid)
        ))

    ])

    .then(function(results) {

        const myItems = getList(results[0]);
        const purchases = getList(results[1]);

        const receivedOffers = getList(results[2]);
        const sentOffers = getList(results[3]);

        const receivedExchanges = getList(results[4]);
        const sentExchanges = getList(results[5]);


        // If an exchange was accepted, mark the user's
        // offered product as exchanged when they next visit My Space.

        const updates = [];

        sentExchanges.forEach(function(exchange) {

            if (exchange.status === "Accepted") {

                const offeredItem = myItems.find(function(item) {
                    return item.id === exchange.offeredProductId;
                });

                if (offeredItem && offeredItem.status === "Available") {

                    updates.push(
                        updateDoc(
                            doc(db, "products", offeredItem.id),
                            { status: "Exchanged" }
                        ).then(function() {
                            offeredItem.status = "Exchanged";
                        })
                    );

                }

            }

        });


        return Promise.all(updates).then(function() {

            renderMySpace(
                myItems,
                purchases,
                receivedOffers,
                sentOffers,
                receivedExchanges,
                sentExchanges
            );

        });

    })

    .catch(function(error) {

        console.log("Dashboard loading error:", error);

        alert("Unable to load My Space. Check Firestore rules.");

    });

}


// ======================================
// DISPLAY DASHBOARD INFORMATION
// ======================================

function renderMySpace(
    myItems,
    purchases,
    receivedOffers,
    sentOffers,
    receivedExchanges,
    sentExchanges
) {

    const listingsBox = document.getElementById("myListings");
    const purchasesBox = document.getElementById("myPurchases");
    const incomingBox = document.getElementById("incomingRequests");
    const sentBox = document.getElementById("sentRequests");

    listingsBox.innerHTML = "";
    purchasesBox.innerHTML = "";
    incomingBox.innerHTML = "";
    sentBox.innerHTML = "";


    // MY LISTINGS

    myItems.forEach(function(item) {

        addDashboardCard(
            listingsBox,
            item.name,
            "Listed for ₹" + item.price,
            item.status
        );

    });


    // MY PURCHASES AND EXCHANGED ITEMS

    purchases.forEach(function(item) {

        addDashboardCard(
            purchasesBox,
            item.name,
            "Seller: " + item.seller,
            item.status
        );

    });


    // RECEIVED BARGAIN REQUESTS

    receivedOffers.forEach(function(offer) {

        const buttons = [];

        if (offer.status === "Pending") {

            buttons.push({
                label: "Accept",
                action: function() {
                    respondToOffer(offer, "Accepted");
                }
            });

            buttons.push({
                label: "Reject",
                action: function() {
                    respondToOffer(offer, "Rejected");
                }
            });

        }

        addDashboardCard(
            incomingBox,
            "Offer for " + offer.productName,
            offer.buyerName + " offered ₹" + offer.offeredPrice,
            offer.status,
            buttons
        );

    });


    // RECEIVED EXCHANGE REQUESTS

    receivedExchanges.forEach(function(exchange) {

        const buttons = [];

        if (exchange.status === "Pending") {

            buttons.push({
                label: "Accept",
                action: function() {
                    respondToExchange(exchange, "Accepted");
                }
            });

            buttons.push({
                label: "Reject",
                action: function() {
                    respondToExchange(exchange, "Rejected");
                }
            });

        }

        addDashboardCard(
            incomingBox,
            "Exchange for " + exchange.targetProductName,
            exchange.requesterName + " offered: " +
                exchange.offeredProductName,
            exchange.status,
            buttons
        );

    });


    // SENT BARGAIN REQUESTS

    sentOffers.forEach(function(offer) {

        addDashboardCard(
            sentBox,
            "Offer for " + offer.productName,
            "Your offer: ₹" + offer.offeredPrice,
            offer.status
        );

    });


    // SENT EXCHANGE REQUESTS

    sentExchanges.forEach(function(exchange) {

        addDashboardCard(
            sentBox,
            "Exchange for " + exchange.targetProductName,
            "You offered: " + exchange.offeredProductName,
            exchange.status
        );

    });


    // EMPTY MESSAGES

    if (myItems.length === 0) {
        listingsBox.textContent = "You have no listings yet.";
    }

    if (purchases.length === 0) {
        purchasesBox.textContent = "No purchases yet.";
    }

    if (receivedOffers.length === 0 &&
        receivedExchanges.length === 0) {
        incomingBox.textContent = "No incoming requests.";
    }

    if (sentOffers.length === 0 &&
        sentExchanges.length === 0) {
        sentBox.textContent = "No sent requests.";
    }

}


// ======================================
// MY SPACE NAVIGATION
// ======================================

mySpaceBtn.addEventListener("click", function() {

    marketBrowse.hidden = true;
    mySpaceSection.hidden = false;

    loadMySpace();

});


backToMarketBtn.addEventListener("click", function() {

    mySpaceSection.hidden = true;
    marketBrowse.hidden = false;

    loadProducts();

});


// ======================================
// CHECK LOGIN STATUS
// ======================================

onAuthStateChanged(auth, function(user) {

    if (user) {

        userName.textContent = "Welcome, " +
            (user.displayName || user.email);

        marketplace.hidden = false;
        loadingMessage.hidden = true;

        loadProducts();

    } else {

        window.location.replace("login.html");

    }

});


// ======================================
// LOGOUT
// ======================================

logoutBtn.addEventListener("click", function() {

    signOut(auth)

        .then(function() {

            window.location.replace("login.html");

        })

        .catch(function(error) {

            console.log(error);
            alert("Unable to logout. Please try again.");

        });

});
