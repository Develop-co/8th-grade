import { Screen } from "@/components/ui";
import RecipesBrowser from "@/components/RecipesBrowser";

export default function RecipesPage() {
    return (
        <Screen title="Traditional Recipes" backHref="/" active="recipes">
            <RecipesBrowser />
        </Screen>
    );
}