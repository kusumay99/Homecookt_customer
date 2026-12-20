import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { useApp } from "./_layout";

const BASE_URL = "https://api.homecookt.com";

const CartScreen = forwardRef((props, ref) => {
  const { isDarkMode } = useApp();

  const [cartItems, setCartItems] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [finalTotal, setFinalTotal] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);

  const [confirmation, setConfirmation] = useState(null);
  const [loadError, setLoadError] = useState(false);

  const sessionHandled = useRef(false);
  const requestId = useRef(0);

  // ============================================================
  // THEME COLORS
  // ============================================================

  const colors = {
    background: isDarkMode ? "#121212" : "#F7F7F7",
    card: isDarkMode ? "#1E1E1E" : "#FFFFFF",
    foreground: isDarkMode ? "#FFFFFF" : "#222222",
    muted: isDarkMode ? "#AAAAAA" : "#777777",
    border: isDarkMode ? "#333333" : "#E5E5E5",
    secondaryBackground: isDarkMode ? "#252525" : "#FFF2E8",
    quantityBackground: isDarkMode ? "#2A2A2A" : "#FFFFFF",
    imagePlaceholder: isDarkMode ? "#333333" : "#EEEEEE",
    orange: "#FF7A00",
    red: "#E53935",
    green: isDarkMode ? "#66BB6A" : "#2E7D32",
    white: "#FFFFFF",
  };

  // ============================================================
  // TOAST MESSAGE
  // ============================================================

  const showToast = useCallback((type, title, message = "") => {
    Toast.show({
      type,
      text1: title,
      text2: message,
      position: "top",
      visibilityTime: 2500,
      autoHide: true,
      topOffset: 55,
    });
  }, []);

  // ============================================================
  // GET TOKEN
  // ============================================================

  const getToken = useCallback(async () => {
    try {
      const values = await AsyncStorage.multiGet([
        "access_token",
        "accessToken",
        "token",
      ]);

      return (
        values.find(([key, value]) => key === "access_token" && value)?.[1] ||
        values.find(([key, value]) => key === "accessToken" && value)?.[1] ||
        values.find(([key, value]) => key === "token" && value)?.[1] ||
        null
      );
    } catch {
      return null;
    }
  }, []);

  // ============================================================
  // HANDLE EXPIRED SESSION
  // ============================================================

  const handleSessionExpired = useCallback(async () => {
    if (sessionHandled.current) return;

    sessionHandled.current = true;
    requestId.current += 1;

    setCartItems([]);
    setCartCount(0);
    setGrandTotal(0);
    setDeliveryFee(0);
    setFinalTotal(0);
    setConfirmation(null);

    try {
      await AsyncStorage.multiRemove([
        "access_token",
        "accessToken",
        "token",
        "refresh_token",
        "refreshToken",
        "user_id",
        "userid",
        "userId",
        "email",
        "name",
        "image",
        "user",
        "profile",
        "profile_completed",
        "onboarding_step",
      ]);
    } catch {
      // Continue to login even if storage cleanup fails.
    }

    showToast(
      "error",
      "Session Expired",
      "Please login again to continue."
    );

    router.replace("/Login_screen");
  }, [showToast]);

  // ============================================================
  // API REQUEST
  // ============================================================

  const cartRequest = useCallback(
    async (path, options = {}) => {
      const token = await getToken();

      if (!token) {
        await handleSessionExpired();
        return null;
      }

      const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      if (response.status === 401) {
        await handleSessionExpired();
        return null;
      }

      const responseText = await response.text();

      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }

      if (!response.ok) {
        const message =
          typeof data?.detail === "string"
            ? data.detail
            : typeof data?.message === "string"
            ? data.message
            : `Request failed (${response.status}).`;

        throw new Error(message);
      }

      return data;
    },
    [getToken, handleSessionExpired]
  );

  // ============================================================
  // FOOD IMAGE
  // ============================================================

  const normalizeImageUrl = useCallback((image) => {
    if (!image) return "";

    if (Array.isArray(image)) {
      for (const item of image) {
        const result = normalizeImageUrl(item);
        if (result) return result;
      }

      return "";
    }

    if (typeof image === "object") {
      return normalizeImageUrl(
        image.url ||
          image.uri ||
          image.image_url ||
          image.image ||
          image.src
      );
    }

    if (typeof image !== "string") return "";

    const value = image.trim();

    if (!value) return "";

    if (
      value.startsWith("https://") ||
      value.startsWith("http://")
    ) {
      return value;
    }

    return `${BASE_URL}/${value.replace(/^\/+/, "")}`;
  }, []);

  const getImageUrl = useCallback(
    (item) => {
      const sources = [
        item?.food_photo,
        item?.food_image,
        item?.image,
        item?.image_url,
        item?.image_urls,
        item?.food?.food_photo,
        item?.food?.food_image,
        item?.food?.image,
        item?.food?.image_url,
        item?.food?.image_urls,
        item?.foodItem?.food_photo,
        item?.foodItem?.food_image,
        item?.foodItem?.image,
        item?.foodItem?.image_url,
        item?.foodItem?.image_urls,
      ];

      for (const source of sources) {
        const image = normalizeImageUrl(source);
        if (image) return image;
      }

      return "";
    },
    [normalizeImageUrl]
  );

  // ============================================================
  // FETCH CART
  // ============================================================

  const fetchCart = useCallback(
    async (showLoader = true) => {
      const currentRequest = ++requestId.current;

      try {
        if (showLoader) setIsLoading(true);

        setLoadError(false);

        const data = await cartRequest("/api/v1/cart");

        if (!data || currentRequest !== requestId.current) return;

        const items = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
          ? data
          : [];

        const subtotal = Number(
          data?.cart_summary?.subtotal ??
            data?.subtotal ??
            data?.cart_summary?.grand_total ??
            data?.grand_total ??
            items.reduce(
              (sum, item) =>
                sum +
                Number(
                  item?.subtotal ??
                    Number(item?.price || 0) *
                      Number(item?.quantity || 1)
                ),
              0
            )
        );

        const fee = Number(
          data?.kitchen?.delivery_fee ??
            data?.cart_summary?.delivery_fee ??
            data?.delivery_fee ??
            0
        );

        const apiTotal =
          data?.cart_summary?.grand_total ??
          data?.grand_total;

        setCartItems(items);
        setGrandTotal(Number.isFinite(subtotal) ? subtotal : 0);
        setDeliveryFee(Number.isFinite(fee) ? fee : 0);

        setFinalTotal(
          apiTotal !== undefined && apiTotal !== null
            ? Number(apiTotal) || 0
            : (Number(subtotal) || 0) + (Number(fee) || 0)
        );

        setCartCount(
          items.reduce(
            (count, item) => count + Number(item?.quantity || 1),
            0
          )
        );
      } catch (error) {
        if (currentRequest !== requestId.current) return;

        setLoadError(true);

        showToast(
          "error",
          "Cart Error",
          error?.message || "Unable to load cart."
        );
      } finally {
        if (showLoader) setIsLoading(false);
      }
    },
    [cartRequest, showToast]
  );

  // ============================================================
  // FETCH CART COUNT
  // ============================================================

  const fetchCartCount = useCallback(async () => {
    try {
      const data = await cartRequest("/api/v1/cart/count");

      if (data) {
        setCartCount(Number(data?.count ?? 0));
      }
    } catch {
      // The cart can still be displayed if the count API fails.
    }
  }, [cartRequest]);

  // ============================================================
  // REFRESH CART
  // ============================================================

  const refreshCart = useCallback(async () => {
    setRefreshing(true);

    try {
      await fetchCart(false);
      await fetchCartCount();
    } finally {
      setRefreshing(false);
    }
  }, [fetchCart, fetchCartCount]);

  useImperativeHandle(
    ref,
    () => ({
      refreshCart,
    }),
    [refreshCart]
  );

  useEffect(() => {
    fetchCart();
    fetchCartCount();
  }, [fetchCart, fetchCartCount]);

  // ============================================================
  // CLEAR CART
  // ============================================================

  const clearCart = () => {
    if (cartItems.length === 0 || isClearing) return;

    setConfirmation({
      type: "clear",
      title: "Clear Cart",
      message: "Are you sure you want to remove all items?",
      action: "Clear Cart",
    });
  };

  const performClearCart = async () => {
    try {
      setIsClearing(true);

      const data = await cartRequest("/api/v1/cart", {
        method: "DELETE",
      });

      if (!data) return;

      setCartItems([]);
      setCartCount(0);
      setGrandTotal(0);
      setDeliveryFee(0);
      setFinalTotal(0);
      setLoadError(false);

      showToast(
        "success",
        "Cart Cleared",
        "All items removed successfully."
      );
    } catch (error) {
      showToast(
        "error",
        "Clear Cart Failed",
        error?.message || "Unable to clear cart."
      );
    } finally {
      setIsClearing(false);
    }
  };

  // ============================================================
  // REMOVE CART ITEM
  // ============================================================

  const removeCartItem = (cartId) => {
    if (cartId == null) {
      showToast("error", "Error", "Cart item is unavailable.");
      return;
    }

    setConfirmation({
      type: "remove",
      cartId,
      title: "Remove Item",
      message: "Do you want to remove this item from your cart?",
      action: "Remove",
    });
  };

  const performRemoveCartItem = async (cartId) => {
    try {
      setRemovingId(cartId);

      const data = await cartRequest(`/api/v1/cart/${cartId}`, {
        method: "DELETE",
      });

      if (!data) return;

      await fetchCart(false);
      await fetchCartCount();

      showToast(
        "success",
        "Item Removed",
        "Item removed from your cart."
      );
    } catch (error) {
      showToast(
        "error",
        "Remove Failed",
        error?.message || "Unable to remove item."
      );
    } finally {
      setRemovingId(null);
    }
  };

  // ============================================================
  // CONFIRM ACTION
  // ============================================================

  const confirmAction = () => {
    const action = confirmation;

    setConfirmation(null);

    if (!action) return;

    if (action.type === "clear") {
      performClearCart();
    } else if (action.type === "remove") {
      performRemoveCartItem(action.cartId);
    }
  };

  // ============================================================
  // UPDATE QUANTITY
  // ============================================================

  const updateCartQuantity = async (cartId, quantity) => {
    if (quantity < 1 || updatingId !== null) return;

    if (cartId == null) {
      showToast("error", "Error", "Cart item is unavailable.");
      return;
    }

    try {
      setUpdatingId(cartId);

      const data = await cartRequest(`/api/v1/cart/${cartId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });

      if (!data) return;

      await fetchCart(false);
      await fetchCartCount();

      showToast(
        "success",
        "Cart Updated",
        "Quantity updated successfully."
      );
    } catch (error) {
      showToast(
        "error",
        "Update Failed",
        error?.message || "Unable to update quantity."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ============================================================
  // FORMAT PRICE
  // ============================================================

  const formatPrice = (value) => {
    return `₹${(Number(value) || 0).toFixed(2)}`;
  };

  // ============================================================
  // RENDER FOOD IMAGE
  // ============================================================

  const renderFoodImage = (item) => {
    const imageUrl = getImageUrl(item);

    if (!imageUrl) {
      return (
        <View
          style={[
            styles.foodImage,
            styles.imagePlaceholder,
            { backgroundColor: colors.imagePlaceholder },
          ]}
        >
          <Ionicons
            name="restaurant-outline"
            size={30}
            color={colors.muted}
          />
        </View>
      );
    }

    return (
      <Image
        source={{ uri: imageUrl }}
        style={styles.foodImage}
        resizeMode="cover"
      />
    );
  };

  // ============================================================
  // CART ITEM
  // ============================================================

  const renderCartItem = ({ item }) => {
    const cartId = item?.cart_id ?? item?.id;
    const quantity = Number(item?.quantity) || 1;
    const price = Number(item?.price) || 0;

    const itemTotal = Number(
      item?.subtotal ?? price * quantity
    );

    const isUpdating = updatingId === cartId;
    const isRemoving = removingId === cartId;

    const disabled =
      updatingId !== null ||
      removingId !== null ||
      isClearing;

    return (
      <View
        style={[
          styles.cartCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        {renderFoodImage(item)}

        <View style={styles.itemContent}>
          <Text
            style={[
              styles.foodName,
              { color: colors.foreground },
            ]}
            numberOfLines={2}
          >
            {item?.food_name ||
              item?.name ||
              item?.food?.food_name ||
              "Food Item"}
          </Text>

          <Text
            style={[
              styles.foodPrice,
              { color: colors.orange },
            ]}
          >
            {formatPrice(price)}
          </Text>

          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={[
                styles.quantityButton,
                {
                  backgroundColor: colors.quantityBackground,
                  borderColor: colors.border,
                },
              ]}
              disabled={disabled || quantity <= 1}
              onPress={() =>
                updateCartQuantity(cartId, quantity - 1)
              }
              accessibilityLabel="Decrease quantity"
            >
              <Text
                style={[
                  styles.quantityButtonText,
                  {
                    color:
                      quantity <= 1
                        ? colors.muted
                        : colors.foreground,
                  },
                ]}
              >
                −
              </Text>
            </TouchableOpacity>

            {isUpdating ? (
              <ActivityIndicator
                size="small"
                color={colors.orange}
                style={styles.quantityLoader}
              />
            ) : (
              <Text
                style={[
                  styles.quantityText,
                  { color: colors.foreground },
                ]}
              >
                {quantity}
              </Text>
            )}

            <TouchableOpacity
              style={[
                styles.quantityButton,
                {
                  backgroundColor: colors.quantityBackground,
                  borderColor: colors.border,
                },
              ]}
              disabled={disabled}
              onPress={() =>
                updateCartQuantity(cartId, quantity + 1)
              }
              accessibilityLabel="Increase quantity"
            >
              <Text
                style={[
                  styles.quantityButtonText,
                  { color: colors.foreground },
                ]}
              >
                +
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.itemRight}>
          <Text
            style={[
              styles.itemTotal,
              { color: colors.foreground },
            ]}
          >
            {formatPrice(itemTotal)}
          </Text>

          <TouchableOpacity
            style={styles.deleteButton}
            disabled={disabled}
            onPress={() => removeCartItem(cartId)}
            accessibilityLabel="Remove item"
          >
            {isRemoving ? (
              <ActivityIndicator
                size="small"
                color={colors.red}
              />
            ) : (
              <Ionicons
                name="trash-outline"
                size={23}
                color={colors.red}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ============================================================
  // EMPTY CART
  // ============================================================

  const renderEmptyCart = () => {
    if (isLoading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color={colors.orange}
          />

          <Text
            style={[
              styles.loadingText,
              { color: colors.muted },
            ]}
          >
            Loading cart...
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <View
          style={[
            styles.emptyIconContainer,
            { backgroundColor: colors.secondaryBackground },
          ]}
        >
          <Ionicons
            name={loadError ? "cloud-offline-outline" : "cart-outline"}
            size={48}
            color={colors.orange}
          />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: colors.foreground },
          ]}
        >
          {loadError ? "Unable to load cart" : "Your cart is empty"}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: colors.muted },
          ]}
        >
          {loadError
            ? "Please try again."
            : "Add some delicious food to your cart."}
        </Text>

        <TouchableOpacity
          style={[
            styles.shopButton,
            { backgroundColor: colors.orange },
          ]}
          onPress={() => {
            if (loadError) {
              refreshCart();
            } else {
              router.replace("/Main_navigation");
            }
          }}
        >
          <Text style={styles.shopButtonText}>
            {loadError ? "Retry" : "Browse Food"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ============================================================
  // CART SUMMARY
  // ============================================================

  const renderSummary = () => {
    if (cartItems.length === 0) return null;

    return (
      <View
        style={[
          styles.summaryContainer,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.summaryLabel,
              { color: colors.muted },
            ]}
          >
            Subtotal
          </Text>

          <Text
            style={[
              styles.summaryValue,
              { color: colors.foreground },
            ]}
          >
            {formatPrice(grandTotal)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.summaryLabel,
              { color: colors.muted },
            ]}
          >
            Delivery
          </Text>

          <Text
            style={[
              styles.summaryValue,
              {
                color:
                  deliveryFee === 0
                    ? colors.green
                    : colors.foreground,
              },
            ]}
          >
            {deliveryFee === 0
              ? "FREE"
              : formatPrice(deliveryFee)}
          </Text>
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: colors.border },
          ]}
        />

        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.grandTotalLabel,
              { color: colors.foreground },
            ]}
          >
            Grand Total
          </Text>

          <Text
            style={[
              styles.grandTotalValue,
              { color: colors.orange },
            ]}
          >
            {formatPrice(finalTotal)}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.checkoutButton,
            { backgroundColor: colors.orange },
          ]}
          disabled={
            isClearing ||
            updatingId !== null ||
            removingId !== null
          }
          onPress={() => router.push("/Checkout_screen")}
        >
          <Text style={styles.checkoutButtonText}>
            Proceed to Checkout
          </Text>

          <Ionicons
            name="arrow-forward"
            size={21}
            color="#FFFFFF"
            style={styles.checkoutArrow}
          />
        </TouchableOpacity>
      </View>
    );
  };

  // ============================================================
  // CUSTOM CONFIRMATION DIALOG
  // ============================================================

  const renderConfirmation = () => (
    <Modal
      visible={confirmation !== null}
      transparent
      animationType="fade"
      onRequestClose={() => setConfirmation(null)}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.card },
          ]}
        >
          <View
            style={[
              styles.modalIcon,
              { backgroundColor: colors.secondaryBackground },
            ]}
          >
            <Ionicons
              name="trash-outline"
              size={28}
              color={colors.red}
            />
          </View>

          <Text
            style={[
              styles.modalTitle,
              { color: colors.foreground },
            ]}
          >
            {confirmation?.title}
          </Text>

          <Text
            style={[
              styles.modalMessage,
              { color: colors.muted },
            ]}
          >
            {confirmation?.message}
          </Text>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[
                styles.modalButton,
                {
                  backgroundColor: colors.quantityBackground,
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}
              onPress={() => setConfirmation(null)}
            >
              <Text
                style={[
                  styles.modalButtonText,
                  { color: colors.foreground },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modalButton,
                { backgroundColor: colors.red },
              ]}
              onPress={confirmAction}
            >
              <Text
                style={[
                  styles.modalButtonText,
                  { color: colors.white },
                ]}
              >
                {confirmation?.action}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ============================================================
  // MAIN SCREEN
  // ============================================================

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: colors.background },
      ]}
      edges={["top", "left", "right", "bottom"]}
    >
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerTitleContainer}>
          <Text
            style={[
              styles.headerTitle,
              { color: colors.foreground },
            ]}
          >
            Cart
          </Text>

          {cartCount > 0 && (
            <View
              style={[
                styles.countBadge,
                { backgroundColor: colors.orange },
              ]}
            >
              <Text style={styles.countBadgeText}>
                {cartCount}
              </Text>
            </View>
          )}
        </View>

        {cartItems.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            disabled={
              isClearing ||
              updatingId !== null ||
              removingId !== null
            }
            onPress={clearCart}
            accessibilityLabel="Clear cart"
          >
            {isClearing ? (
              <ActivityIndicator
                size="small"
                color={colors.red}
              />
            ) : (
              <Ionicons
                name="trash-outline"
                size={23}
                color={colors.red}
              />
            )}
          </TouchableOpacity>
        )}
      </View>

      {cartItems.length === 0 ? (
        renderEmptyCart()
      ) : (
        <View style={styles.body}>
          <FlatList
            data={cartItems}
            keyExtractor={(item, index) =>
              String(item?.cart_id ?? item?.id ?? index)
            }
            renderItem={renderCartItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refreshCart}
                tintColor={colors.orange}
                colors={[colors.orange]}
              />
            }
          />

          {renderSummary()}
        </View>
      )}

      {renderConfirmation()}
    </SafeAreaView>
  );
});

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  header: {
    minHeight: 64,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  headerTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
  },

  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },

  countBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  clearButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  body: {
    flex: 1,
  },

  listContent: {
    padding: 16,
    paddingBottom: 20,
  },

  cartCard: {
    minHeight: 118,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",

    ...Platform.select({
      ios: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
    }),
  },

  foodImage: {
    width: 82,
    height: 82,
    borderRadius: 10,
    backgroundColor: "#EEEEEE",
  },

  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },

  itemContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  foodName: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 21,
  },

  foodPrice: {
    marginTop: 5,
    fontSize: 15,
    fontWeight: "700",
  },

  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
  },

  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  quantityButtonText: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: "500",
  },

  quantityText: {
    minWidth: 32,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },

  quantityLoader: {
    width: 32,
    height: 30,
  },

  itemRight: {
    minWidth: 62,
    height: 88,
    alignItems: "flex-end",
    justifyContent: "space-between",
  },

  itemTotal: {
    fontSize: 16,
    fontWeight: "800",
  },

  deleteButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  summaryContainer: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === "ios" ? 12 : 18,
    borderTopWidth: 1,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  summaryLabel: {
    fontSize: 14,
    fontWeight: "400",
  },

  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
  },

  divider: {
    height: 1,
    marginVertical: 8,
  },

  grandTotalLabel: {
    fontSize: 17,
    fontWeight: "700",
  },

  grandTotalValue: {
    fontSize: 18,
    fontWeight: "800",
  },

  checkoutButton: {
    height: 54,
    borderRadius: 12,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  checkoutButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  checkoutArrow: {
    marginLeft: 10,
  },

  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  emptyIconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },

  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 21,
  },

  shopButton: {
    paddingHorizontal: 28,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },

  shopButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  modalCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
  },

  modalIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },

  modalMessage: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },

  modalButtons: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },

  modalButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },

  modalButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
});

export default CartScreen;