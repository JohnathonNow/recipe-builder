function calculateRecipeMacros(recipe) {
    const ingredients = Storage.getIngredients();
    let totals = { cal: 0, pro: 0, fat: 0, carb: 0, fiber: 0, sugar: 0, sod: 0 };
    recipe.ingredients.forEach(item => {
        const ing = ingredients.find(i => i.name === item.name);
        if (ing) {
            const ratio = item.amount / ing.purchaseQty;
            Object.keys(totals).forEach(key => totals[key] += (ing[key] || 0) * ratio);
        }
    });
    return totals;
}

function addIngredientRow() {
    const container = document.getElementById('recipe-ingredients-input');
    const ingredients = Storage.getIngredients();
    const row = document.createElement('div');
    row.className = 'ingredient-row';
    row.innerHTML = `
        <select class="rec-ing-select">${ingredients.map(i => `<option value="${i.name}">${i.name}</option>`).join('')}</select>
        <input type="number" class="rec-ing-qty" placeholder="oz" step="0.1">
        <button type="button" class="danger" onclick="this.parentElement.remove()">X</button>`;
    container.appendChild(row);
}

function duplicateRecipe(index) {
    const recipes = Storage.getRecipes();
    const copy = { ...recipes[index], name: `${recipes[index].name} (Copy)` };
    recipes.push(copy);
    Storage.save('recipes', recipes);
    UI.renderRecipes();
}

function deleteIngredient(index) {
    const ings = Storage.getIngredients();
    ings.splice(index, 1);
    Storage.save('ingredients', ings);
    UI.renderIngredients();
}

function deleteRecipe(index) {
    const recipes = Storage.getRecipes();
    recipes.splice(index, 1);
    Storage.save('recipes', recipes);
    UI.renderRecipes();
}

function generateShoppingList() {
    const plan = Storage.getPlan();
    const recipes = Storage.getRecipes();
    const ingredients = Storage.getIngredients();
    let needed = {};
    plan.forEach(p => {
        const recipe = recipes.find(r => r.name === p.recipeName);
        if (recipe) recipe.ingredients.forEach(i => needed[i.name] = (needed[i.name] || 0) + i.amount);
    });
    const report = Object.keys(needed).map(name => {
        const ing = ingredients.find(i => i.name === name);
        if (!ing) return null;
        const units = Math.ceil(needed[name] / ing.purchaseQty);
        return { name, units, leftover: (units * ing.purchaseQty) - needed[name] };
    }).filter(x => x);
    UI.renderShoppingList(report);
}

// Form listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('ingredient-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const ings = Storage.getIngredients();
        ings.push({
            name: document.getElementById('ing-name').value,
            purchaseQty: parseFloat(document.getElementById('ing-qty').value),
            cal: parseFloat(document.getElementById('ing-cal').value || 0),
            pro: parseFloat(document.getElementById('ing-pro').value || 0),
            fat: parseFloat(document.getElementById('ing-fat').value || 0),
            carb: parseFloat(document.getElementById('ing-carb').value || 0),
            fiber: parseFloat(document.getElementById('ing-fiber').value || 0),
            sugar: parseFloat(document.getElementById('ing-sugar').value || 0),
            sod: parseFloat(document.getElementById('ing-sod').value || 0)
        });
        Storage.save('ingredients', ings);
        UI.renderIngredients();
        e.target.reset();
    });

    document.getElementById('recipe-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const recipes = Storage.getRecipes();
        const rows = document.querySelectorAll('.ingredient-row');
        recipes.push({
            name: document.getElementById('rec-name').value,
            steps: document.getElementById('rec-steps').value,
            ingredients: Array.from(rows).map(r => ({
                name: r.querySelector('.rec-ing-select').value,
                amount: parseFloat(r.querySelector('.rec-ing-qty').value)
            }))
        });
        Storage.save('recipes', recipes);
        UI.renderRecipes();
        e.target.reset();
        document.getElementById('recipe-ingredients-input').innerHTML = '';
    });
});

async function importFromTJ() {
    const urlInput = document.getElementById('tj-url');
    const status = document.getElementById('import-status');
    const url = urlInput.value;

    if (!url.includes('traderjoes.com')) {
        alert("Please enter a valid Trader Joe's product link.");
        return;
    }

    status.innerText = "Fetching data...";

    try {
        // Using a free CORS proxy to get the HTML
        const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
        const data = await response.json();
        const htmlString = data.contents;

        // Parse the HTML string
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');

        // Trader Joe's stores nutritional info in a JSON-LD script tag or specific classes
        // We will look for the Product JSON object often hidden in the script
        const jsonScript = doc.querySelector('script[type="application/ld+json"]');
        let productData = {};
        if (jsonScript) {
            productData = JSON.parse(jsonScript.innerText);
        }

        // Mapping Trader Joe's structure to your App structure
        // Note: Nutritional parsing logic depends on TJ's specific HTML structure
        const name = doc.querySelector('.ProductDetails_main__title__1iC_Q')?.innerText || productData.name || "New TJ Item";

        // TJ's site usually lists "Net Weight". We try to find the oz.
        const weightText = doc.querySelector('.ProductDetails_main__description__3-y-v')?.innerText || "";
        const ozMatch = weightText.match(/(\d+(\.\d+)?)\s*oz/i);
        const oz = ozMatch ? parseFloat(ozMatch[1]) : 16; // Default to 16 if not found

        // Helper to find nutrition in the text/table
        const getVal = (label) => {
            const el = Array.from(doc.querySelectorAll('span, td')).find(e => e.innerText.includes(label));
            return el ? parseFloat(el.nextElementSibling.innerText) : 0;
        };

        const newIng = {
            name: `TJ's ${name}`,
            purchaseQty: oz,
            cal: getVal('Calories'),
            pro: getVal('Protein'),
            fat: getVal('Total Fat'),
            carb: getVal('Total Carbohydrate'),
            fiber: getVal('Dietary Fiber'),
            sugar: getVal('Total Sugars'),
            sod: getVal('Sodium')
        };

        // Populate the form with the found data so the user can verify it
        document.getElementById('ing-name').value = newIng.name;
        document.getElementById('ing-qty').value = newIng.purchaseQty;
        document.getElementById('ing-cal').value = newIng.cal;
        document.getElementById('ing-pro').value = newIng.pro;
        document.getElementById('ing-fat').value = newIng.fat;
        document.getElementById('ing-carb').value = newIng.carb;
        document.getElementById('ing-fiber').value = newIng.fiber;
        document.getElementById('ing-sugar').value = newIng.sugar;
        document.getElementById('ing-sod').value = newIng.sod;

        status.innerText = "Data pulled! Review and click 'Save Ingredient' below.";
        urlInput.value = "";
    } catch (err) {
        console.error(err);
        status.innerText = "Error importing. TJ's site structure might have changed.";
    }
}
