
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { useApp } from "./_layout";

const BASE_URL = "https://api.homecookt.com";

const showToast = (title, message, onPress) => {
  Toast.show({
    type: "info",
    text1: title || "",
    text2: message || "",
    position: "top",
    topOffset: 55,
    visibilityTime: 3500,
    onPress: () => {
      Toast.hide();
      onPress?.();
    },
  });
};

const DishDetailScreen = () => {
  const { isDarkMode, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const params = useLocalSearchParams();

  const rawDish = Array.isArray(params.dish)
    ? params.dish[0]
    : params.dish;

  const initialDish = useMemo(() => {
    try {
      const parsed = rawDish ? JSON.parse(rawDish) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [rawDish]);

  const [dish, setDish] = useState(initialDish);
  const [refreshing, setRefreshing] = useState(false);
  const [token, setToken] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [detailNotice, setDetailNotice] = useState("");

  const firstValue = (...values) =>
    values.find(
      (value) => value !== undefined && value !== null && value !== ""
    );

  const dishId = firstValue(
    dish?.id,
    dish?.food_id,
    dish?.foodId,
    initialDish?.id,
    initialDish?.food_id,
    initialDish?.foodId
  );

  const foodName = firstValue(
    dish?.name,
    dish?.food_name,
    dish?.foodName,
    initialDish?.name,
    initialDish?.food_name,
    "Food Item"
  );

  const foodDescription = firstValue(
    dish?.description,
    dish?.food_description,
    initialDish?.description,
    initialDish?.food_description,
    "No description provided."
  );

  const foodPrice =
    Number(
      firstValue(
        dish?.price,
        dish?.food_price,
        initialDish?.price,
        initialDish?.food_price,
        0
      )
    ) || 0;

  const rating =
    Number(
      firstValue(
        dish?.average_rating,
        dish?.rating,
        dish?.avg_rating,
        initialDish?.average_rating,
        initialDish?.rating,
        0
      )
    ) || 0;

  const ratingCount =
    Number(
      firstValue(
        dish?.total_reviews,
        dish?.review_count,
        dish?.rating_count,
        dish?.reviews_count,
        initialDish?.total_reviews,
        initialDish?.review_count,
        reviews.length,
        0
      )
    ) || 0;

  const category = firstValue(
    dish?.category,
    dish?.food_category,
    initialDish?.category,
    initialDish?.food_category,
    "Homemade"
  );

  const heroImage = firstValue(
    dish?.image,
    dish?.image_url,
    dish?.imageUrl,
    dish?.food_image,
    dish?.food_image_url,
    dish?.image_urls?.[0],
    dish?.images?.[0],
    initialDish?.image,
    initialDish?.image_url,
    initialDish?.image_urls?.[0],
    initialDish?.images?.[0]
  );

  const kitchen = firstValue(
    dish?.kitchen,
    dish?.kitchen_details,
    dish?.kitchen_info,
    initialDish?.kitchen,
    initialDish?.kitchen_details,
    initialDish?.kitchen_info,
    {}
  );

  const kitchenName =
    typeof kitchen === "string"
      ? kitchen
      : firstValue(
          kitchen?.kitchen_name,
          kitchen?.name,
          dish?.kitchen_name,
          dish?.kitchenName,
          initialDish?.kitchen_name,
          initialDish?.kitchenName
        );

  const totalPrice = foodPrice * quantity;

  const normalizeFood = useCallback((item) => {
    if (!item || typeof item !== "object") return null;

    return {
      ...item,
      id: firstValue(item.id, item.food_id, item.foodId),
      name: firstValue(item.name, item.food_name, item.foodName, "Food Item"),
      description: firstValue(
        item.description,
        item.food_description,
        ""
      ),
      price: Number(firstValue(item.price, item.food_price, 0)) || 0,
      image: firstValue(
        item.image,
        item.image_url,
        item.imageUrl,
        item.food_image,
        item.food_image_url,
        item.image_urls?.[0],
        item.images?.[0]
      ),
      rating:
        Number(
          firstValue(
            item.rating,
            item.average_rating,
            item.avg_rating,
            0
          )
        ) || 0,
    };
  }, []);

  const getToken = useCallback(async () => {
    try {
      const storedToken =
        (await AsyncStorage.getItem("access_token")) ||
        (await AsyncStorage.getItem("accessToken")) ||
        (await AsyncStorage.getItem("token"));

      setToken(storedToken || "");
      return storedToken || "";
    } catch (error) {
      console.log("TOKEN ERROR:", error);
      return "";
    }
  }, []);

  const fetchFoodDetail = useCallback(async () => {
    if (!dishId) {
      setDetailNotice(
        "Food ID is missing. Showing available food information."
      );
      return;
    }

    try {
      const storedToken =
        (await AsyncStorage.getItem("access_token")) ||
        (await AsyncStorage.getItem("accessToken")) ||
        (await AsyncStorage.getItem("token"));

      const headers = { Accept: "application/json" };

      if (storedToken) {
        headers.Authorization = `Bearer ${storedToken}`;
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/food/${dishId}`,
        {
          method: "GET",
          headers,
        }
      );

      const responseText = await response.text();
      let decoded = {};

      try {
        decoded = responseText ? JSON.parse(responseText) : {};
      } catch {
        decoded = { message: responseText };
      }

      console.log("FOOD DETAIL STATUS:", response.status);
      console.log("FOOD DETAIL RESPONSE:", decoded);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setDetailNotice(
            "Showing available food information. Sign in again if you need to load additional details."
          );
          return;
        }

        throw new Error(
          decoded?.detail ||
            decoded?.message ||
            "Unable to refresh food details."
        );
      }

      let serverFood =
        decoded?.data?.food ??
        decoded?.data?.item ??
        decoded?.data ??
        decoded?.food ??
        decoded?.item ??
        decoded;

      if (Array.isArray(serverFood)) {
        serverFood = serverFood[0] || {};
      }

      if (serverFood && typeof serverFood === "object") {
        setDish((previous) => ({
          ...previous,
          ...serverFood,
          ...normalizeFood(serverFood),
          kitchen: firstValue(
            serverFood?.kitchen,
            serverFood?.kitchen_details,
            serverFood?.kitchen_info,
            previous?.kitchen
          ),
        }));

        setDetailNotice("");
      }
    } catch (error) {
      console.log("FETCH FOOD DETAIL ERROR:", error);

      setDetailNotice(
        "Showing available food information. Some additional details could not be refreshed."
      );
    }
  }, [dishId, normalizeFood]);

  const fetchReviews = useCallback(async () => {
    if (!dishId) return;

    setReviewsLoading(true);

    try {
      const response = await fetch(
        `${BASE_URL}/api/v1/food-reviews/${dishId}`,
        { headers: { Accept: "application/json" } }
      );

      const text = await response.text();
      let decoded = {};

      try {
        decoded = text ? JSON.parse(text) : {};
      } catch {
        decoded = {};
      }

      if (!response.ok) {
        console.log("REVIEWS STATUS:", response.status, decoded);
        setReviews([]);
        return;
      }

      const result =
        decoded?.data?.reviews ??
        decoded?.data ??
        decoded?.reviews ??
        decoded?.items ??
        decoded;

      setReviews(Array.isArray(result) ? result : []);
    } catch (error) {
      console.log("FETCH REVIEWS ERROR:", error);
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [dishId]);

  const loadFavorite = useCallback(async () => {
    if (!dishId) return;

    try {
      const stored = await AsyncStorage.getItem("favorite_foods");
      const favorites = stored ? JSON.parse(stored) : [];

      setIsFavorite(
        Array.isArray(favorites) &&
          favorites.some((item) => String(item) === String(dishId))
      );
    } catch (error) {
      console.log("LOAD FAVORITE ERROR:", error);
    }
  }, [dishId]);

  const toggleFavorite = async () => {
    if (!dishId) return;

    try {
      const stored = await AsyncStorage.getItem("favorite_foods");
      let favorites = [];

      try {
        const parsed = stored ? JSON.parse(stored) : [];
        favorites = Array.isArray(parsed) ? parsed : [];
      } catch {
        favorites = [];
      }

      const exists = favorites.some(
        (item) => String(item) === String(dishId)
      );

      const updated = exists
        ? favorites.filter((item) => String(item) !== String(dishId))
        : [...favorites, dishId];

      await AsyncStorage.setItem(
        "favorite_foods",
        JSON.stringify(updated)
      );

      setIsFavorite(!exists);

      showToast(
        "Favorites",
        exists
          ? "Removed from favorites."
          : "Added to favorites."
      );
    } catch (error) {
      console.log("TOGGLE FAVORITE ERROR:", error);
      showToast("Error", "Unable to update favorites.");
    }
  };

  useEffect(() => {
    getToken();
    loadFavorite();
    fetchFoodDetail();
    fetchReviews();
  }, [getToken, loadFavorite, fetchFoodDetail, fetchReviews]);

  const refreshPage = async () => {
    setRefreshing(true);

    try {
      await Promise.all([
        fetchFoodDetail(),
        fetchReviews(),
        loadFavorite(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const addToCartRequest = async (replaceCart = false) => {
    if (!dishId) {
      showToast("Food unavailable", "The food ID is missing.");
      return null;
    }

    const currentToken =
      token ||
      (await AsyncStorage.getItem("access_token")) ||
      (await AsyncStorage.getItem("accessToken")) ||
      (await AsyncStorage.getItem("token"));

    if (!currentToken) {
      showToast(
        "Login Required",
        "Tap here to log in and add food to your cart.",
        () => router.push("/Login_screen")
      );

      return null;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/v1/cart/add`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${currentToken}`,
        },
        body: JSON.stringify({
          food_id: dishId,
          quantity,
          replace_cart: replaceCart,
        }),
      });

      const text = await response.text();
      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text };
      }

      console.log("ADD CART STATUS:", response.status, data);

      return {
        ok: response.ok,
        status: response.status,
        data,
      };
    } catch (error) {
      console.log("ADD CART ERROR:", error);
      showToast("Network Error", "Could not connect to the server.");
      return null;
    }
  };

  const handleAddToCart = async () => {
    if (addingToCart) return;

    setAddingToCart(true);

    try {
      const result = await addToCartRequest(false);

      if (!result) return;

      if (result.ok) {
        showToast("Success", "Food added to your cart.");
        router.push("/Cart_screen");
        return;
      }

      const replaceRequired =
        result.data?.replace_required === true ||
        result.data?.replaceRequired === true;

      if (replaceRequired) {
        showToast(
          "Replace Cart?",
          "Tap here to replace your existing cart with this kitchen's food.",
          async () => {
            setAddingToCart(true);

            try {
              const replacement = await addToCartRequest(true);

              if (replacement?.ok) {
                showToast("Success", "Your cart has been replaced.");
                router.push("/Cart_screen");
              } else {
                showToast(
                  "Unable to Add",
                  replacement?.data?.detail ||
                    replacement?.data?.message ||
                    "Unable to replace your cart."
                );
              }
            } finally {
              setAddingToCart(false);
            }
          }
        );

        return;
      }

      showToast(
        "Unable to Add",
        result.data?.detail ||
          result.data?.message ||
          "Unable to add this food to your cart."
      );
    } finally {
      setAddingToCart(false);
    }
  };

  const submitReview = async () => {
    if (!dishId) {
      showToast("Error", "Food ID is missing.");
      return;
    }

    if (!reviewComment.trim()) {
      showToast("Review Required", "Please write a review first.");
      return;
    }

    const currentToken =
      token ||
      (await AsyncStorage.getItem("access_token")) ||
      (await AsyncStorage.getItem("accessToken")) ||
      (await AsyncStorage.getItem("token"));

    if (!currentToken) {
      showToast(
        "Login Required",
        "Tap here to log in and submit your review.",
        () => router.push("/Login_screen")
      );

      return;
    }

    setSubmittingReview(true);

    try {
      const response = await fetch(
        `${BASE_URL}/api/v1/food-review/${dishId}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify({
            rating: reviewRating,
            comment: reviewComment.trim(),
          }),
        }
      );

      const text = await response.text();
      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data?.detail || data?.message || "Unable to submit review."
        );
      }

      setReviewComment("");
      setReviewRating(5);

      showToast("Thank You", "Your review was submitted.");

      await fetchReviews();
    } catch (error) {
      showToast(
        "Unable to Submit",
        error?.message || "Please try again later."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const Stars = ({
    value = 0,
    size = 17,
    interactive = false,
    onSelect,
  }) => (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity
          key={star}
          disabled={!interactive}
          onPress={() => onSelect?.(star)}
          style={interactive ? styles.starTouch : undefined}
        >
          <Ionicons
            name={
              star <= Math.round(Number(value) || 0)
                ? "star"
                : "star-outline"
            }
            size={size}
            color={colors.gold || "#FBBF24"}
          />
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderDetail = (label, value) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      typeof value === "object"
    ) {
      return null;
    }

    return (
      <View key={label} style={styles.detailRow}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{String(value)}</Text>
      </View>
    );
  };

  const extraDetails = [
    ["Preparation Time", dish?.preparation_time ?? dish?.prep_time],
    ["Serving Size", dish?.serving_size ?? dish?.servingSize],
    ["Available Quantity", dish?.available_quantity ?? dish?.availableQuantity],
    ["Dietary Type", dish?.dietary_type ?? dish?.food_type],
    ["Cuisine", dish?.cuisine ?? dish?.cuisine_type],
    [
      "Ingredients",
      Array.isArray(dish?.ingredients)
        ? dish.ingredients.join(", ")
        : dish?.ingredients,
    ],
    [
      "Allergens",
      Array.isArray(dish?.allergens)
        ? dish.allergens.join(", ")
        : dish?.allergens,
    ],
    ["Kitchen", kitchenName],
    ["Kitchen Address", kitchen?.address ?? dish?.kitchen_address],
    ["Kitchen Phone", kitchen?.phone ?? dish?.kitchen_phone],
    ["Average Rating", rating > 0 ? rating.toFixed(1) : null],
    ["Total Reviews", dish?.total_reviews ?? dish?.review_count],
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={23}
              color={colors.foreground}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Food Details</Text>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={toggleFavorite}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={24}
              color={
                isFavorite
                  ? colors.destructive
                  : colors.foreground
              }
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refreshPage}
              tintColor={colors.orange}
              colors={[colors.orange]}
            />
          }
        >
          <View style={styles.hero}>
            {heroImage ? (
              <Image
                source={{ uri: String(heroImage) }}
                style={styles.heroImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons
                  name="restaurant-outline"
                  size={64}
                  color={colors.orange}
                />
                <Text style={styles.mutedText}>
                  No food image available
                </Text>
              </View>
            )}

            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{category}</Text>
            </View>

            {Array.isArray(dish?.badges) && dish.badges.length > 0 ? (
              <View style={styles.badgeList}>
                {dish.badges.map((badge, index) => (
                  <View
                    key={`${badge}-${index}`}
                    style={styles.foodBadge}
                  >
                    <Text style={styles.foodBadgeText}>
                      {String(badge)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.foodName}>{foodName}</Text>

            <View style={styles.ratingLine}>
              <Stars value={rating} />

              <Text style={styles.ratingText}>
                {rating > 0 ? rating.toFixed(1) : "Not rated yet"}
              </Text>

              {ratingCount > 0 ? (
                <Text style={styles.mutedSmall}>
                  ({ratingCount} reviews)
                </Text>
              ) : null}
            </View>

            <Text style={styles.description}>
              {foodDescription}
            </Text>

            <View style={styles.priceRow}>
              <View>
                <Text style={styles.mutedSmall}>Price per item</Text>
                <Text style={styles.price}>
                  ₹{foodPrice.toFixed(2)}
                </Text>
              </View>

              <View style={styles.quantityControl}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    setQuantity((q) => Math.max(1, q - 1))
                  }
                >
                  <Ionicons
                    name="remove"
                    size={20}
                    color={colors.foreground}
                  />
                </TouchableOpacity>

                <Text style={styles.quantity}>{quantity}</Text>

                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => setQuantity((q) => q + 1)}
                >
                  <Ionicons
                    name="add"
                    size={20}
                    color={colors.foreground}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {detailNotice ? (
            <View style={styles.notice}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={colors.orange}
              />
              <Text style={styles.noticeText}>{detailNotice}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Food Information</Text>

            {extraDetails.some(
              ([, value]) =>
                value !== undefined &&
                value !== null &&
                value !== ""
            ) ? (
              extraDetails.map(([label, value]) =>
                renderDetail(label, value)
              )
            ) : (
              <Text style={styles.mutedText}>
                Additional food information has not been provided by the server.
              </Text>
            )}

            {Array.isArray(dish?.image_urls) &&
            dish.image_urls.length > 1 ? (
              <>
                <Text style={styles.subheading}>Food Images</Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                >
                  {dish.image_urls.slice(1).map((uri, index) => (
                    <Image
                      key={`${uri}-${index}`}
                      source={{ uri }}
                      style={styles.extraImage}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              </>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Customer Reviews</Text>

            <Text style={styles.formLabel}>Your rating</Text>

            <Stars
              value={reviewRating}
              size={27}
              interactive
              onSelect={setReviewRating}
            />

            <TextInput
              style={styles.reviewInput}
              value={reviewComment}
              onChangeText={setReviewComment}
              placeholder="Share your experience..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[
                styles.primaryButton,
                submittingReview && styles.disabled,
              ]}
              disabled={submittingReview}
              onPress={submitReview}
            >
              {submittingReview ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons
                    name="send-outline"
                    size={18}
                    color={colors.white}
                  />
                  <Text style={styles.primaryButtonText}>
                    Submit Review
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {reviewsLoading ? (
              <ActivityIndicator
                style={styles.reviewLoader}
                color={colors.orange}
              />
            ) : reviews.length === 0 ? (
              <View style={styles.emptyReviews}>
                <Ionicons
                  name="chatbubble-outline"
                  size={30}
                  color={colors.mutedForeground}
                />
                <Text style={styles.mutedText}>No reviews yet.</Text>
              </View>
            ) : (
              reviews.map((review, index) => {
                const name =
                  review?.user_name ??
                  review?.username ??
                  review?.name ??
                  review?.user?.name ??
                  "Customer";

                const comment =
                  review?.comment ??
                  review?.review ??
                  review?.review_text ??
                  review?.description ??
                  "";

                const reviewScore =
                  Number(review?.rating ?? review?.stars ?? 0) || 0;

                const avatar =
                  review?.user_image ??
                  review?.profile_image ??
                  review?.avatar ??
                  review?.user?.image;

                return (
                  <View
                    key={review?.review_id ?? review?.id ?? index}
                    style={styles.reviewCard}
                  >
                    <View style={styles.reviewHeader}>
                      {avatar ? (
                        <Image
                          source={{ uri: avatar }}
                          style={styles.avatar}
                        />
                      ) : (
                        <View style={styles.avatarPlaceholder}>
                          <Ionicons
                            name="person"
                            size={20}
                            color={colors.mutedForeground}
                          />
                        </View>
                      )}

                      <View style={styles.reviewUser}>
                        <Text style={styles.reviewName}>{name}</Text>
                        <Stars value={reviewScore} size={14} />
                      </View>
                    </View>

                    {comment ? (
                      <Text style={styles.reviewComment}>
                        {comment}
                      </Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.bottomSpace} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <View>
            <Text style={styles.mutedSmall}>Total price</Text>
            <Text style={styles.totalPrice}>
              ₹{totalPrice.toFixed(2)}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              styles.cartButton,
              addingToCart && styles.disabled,
            ]}
            disabled={addingToCart}
            onPress={handleAddToCart}
          >
            {addingToCart ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Ionicons
                  name="cart-outline"
                  size={21}
                  color={colors.white}
                />
                <Text style={styles.primaryButtonText}>
                  Add to Cart
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      height: 60,
      paddingHorizontal: 15,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    headerButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerTitle: {
      flex: 1,
      textAlign: "center",
      fontSize: 18,
      fontWeight: "800",
      color: colors.foreground,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 18,
    },
    hero: {
      height: 270,
      backgroundColor: colors.muted,
      position: "relative",
    },
    heroImage: {
      width: "100%",
      height: "100%",
    },
    imagePlaceholder: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    categoryBadge: {
      position: "absolute",
      bottom: 15,
      left: 15,
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 18,
      backgroundColor: colors.card,
    },
    categoryText: {
      color: colors.orange,
      fontWeight: "800",
      fontSize: 12,
    },
    badgeList: {
      position: "absolute",
      right: 12,
      top: 12,
      alignItems: "flex-end",
      gap: 5,
    },
    foodBadge: {
      backgroundColor: colors.orange,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    foodBadgeText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: "800",
    },
    card: {
      marginHorizontal: 15,
      marginTop: 14,
      padding: 17,
      borderRadius: 17,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    foodName: {
      fontSize: 25,
      lineHeight: 32,
      fontWeight: "800",
      color: colors.foreground,
    },
    ratingLine: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 7,
      marginTop: 10,
    },
    starsRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    starTouch: {
      paddingRight: 3,
    },
    ratingText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.foreground,
    },
    description: {
      marginTop: 14,
      fontSize: 14,
      lineHeight: 22,
      color: colors.mutedForeground,
    },
    priceRow: {
      marginTop: 18,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    price: {
      marginTop: 3,
      fontSize: 25,
      fontWeight: "900",
      color: colors.orange,
    },
    quantityControl: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    quantityButton: {
      width: 38,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    quantity: {
      minWidth: 27,
      textAlign: "center",
      color: colors.foreground,
      fontWeight: "800",
    },
    sectionTitle: {
      fontSize: 19,
      fontWeight: "800",
      color: colors.foreground,
      marginBottom: 12,
    },
    subheading: {
      marginTop: 17,
      marginBottom: 10,
      fontSize: 15,
      fontWeight: "800",
      color: colors.foreground,
    },
    detailRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12,
    },
    detailLabel: {
      flex: 0.9,
      fontSize: 13,
      color: colors.mutedForeground,
    },
    detailValue: {
      flex: 1.1,
      textAlign: "right",
      fontSize: 13,
      fontWeight: "600",
      color: colors.foreground,
    },
    extraImage: {
      width: 135,
      height: 110,
      borderRadius: 12,
      marginRight: 10,
      backgroundColor: colors.muted,
    },
    notice: {
      marginHorizontal: 15,
      marginTop: 12,
      padding: 12,
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    noticeText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 18,
      color: colors.mutedForeground,
    },
    formLabel: {
      marginBottom: 8,
      fontSize: 13,
      color: colors.mutedForeground,
    },
    reviewInput: {
      minHeight: 100,
      marginTop: 14,
      marginBottom: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      color: colors.foreground,
      fontSize: 14,
      lineHeight: 20,
    },
    primaryButton: {
      minHeight: 46,
      paddingHorizontal: 17,
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.orange,
    },
    primaryButtonText: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.white,
    },
    disabled: {
      opacity: 0.65,
    },
    reviewLoader: {
      marginTop: 20,
    },
    emptyReviews: {
      alignItems: "center",
      paddingVertical: 23,
      gap: 8,
    },
    reviewCard: {
      marginTop: 12,
      padding: 13,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    reviewHeader: {
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
    },
    avatarPlaceholder: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.muted,
    },
    reviewUser: {
      flex: 1,
      marginLeft: 10,
      gap: 4,
    },
    reviewName: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.foreground,
    },
    reviewComment: {
      marginTop: 10,
      fontSize: 13,
      lineHeight: 20,
      color: colors.mutedForeground,
    },
    mutedText: {
      marginTop: 8,
      fontSize: 13,
      lineHeight: 19,
      color: colors.mutedForeground,
      textAlign: "center",
    },
    mutedSmall: {
      fontSize: 12,
      color: colors.mutedForeground,
    },
    bottomBar: {
      minHeight: 76,
      paddingHorizontal: 15,
      paddingVertical: 11,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.card,
    },
    totalPrice: {
      marginTop: 3,
      fontSize: 22,
      fontWeight: "900",
      color: colors.foreground,
    },
    cartButton: {
      minWidth: 160,
      flex: 0.65,
    },
    bottomSpace: {
      height: 10,
    },
  });

export default DishDetailScreen;
