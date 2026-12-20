import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useApp } from "./_layout";

const BASE_URL = "https://api.homecookt.com";

// ============================================================
// SEARCH SCREEN
// ============================================================

const SearchScreen = () => {
  const { isDarkMode, colors } = useApp();

  // ============================================================
  // RESPONSIVE SCREEN SIZE
  // ============================================================

  const { width: screenWidth } = useWindowDimensions();

  /*
   * Base design width = 375
   *
   * The scale is intentionally limited so that:
   * - Small iPhones do not become cramped
   * - Large iPhones/iPads do not become excessively large
   */
  const scale = Math.min(
    Math.max(screenWidth / 375, 0.88),
    1.15
  );

  const rs = (value) =>
    Math.round(value * scale);

  const horizontalPadding =
    screenWidth < 360
      ? 12
      : screenWidth < 390
      ? 14
      : screenWidth < 600
      ? 16
      : 24;

  // ============================================================
  // STATE
  // ============================================================

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestionsLoading, setIsSuggestionsLoading] =
    useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const [showSuggestions, setShowSuggestions] =
    useState(true);

  // ============================================================
  // REFS
  // ============================================================

  const searchInputRef = useRef(null);

  const searchTimeoutRef = useRef(null);
  const suggestionTimeoutRef = useRef(null);

  const searchRequestIdRef = useRef(0);
  const suggestionRequestIdRef = useRef(0);

  // ============================================================
  // GET TOKEN
  // ============================================================

  const getToken = async () => {
    try {
      const accessToken =
        await AsyncStorage.getItem("access_token");

      if (accessToken) {
        return accessToken;
      }

      const accessToken2 =
        await AsyncStorage.getItem("accessToken");

      if (accessToken2) {
        return accessToken2;
      }

      const token =
        await AsyncStorage.getItem("token");

      if (token) {
        return token;
      }

      return "";
    } catch (error) {
      console.log(
        "GET TOKEN ERROR =>",
        error
      );

      return "";
    }
  };

  // ============================================================
  // NORMALIZE IMAGE URL
  // ============================================================

  const getImageUrl = (image) => {
    if (!image) {
      return null;
    }

    if (Array.isArray(image)) {
      if (image.length === 0) {
        return null;
      }

      image = image[0];
    }

    const imageString =
      String(image).trim();

    if (!imageString) {
      return null;
    }

    if (
      imageString.startsWith("http://") ||
      imageString.startsWith("https://")
    ) {
      return imageString;
    }

    if (imageString.startsWith("/")) {
      return `${BASE_URL}${imageString}`;
    }

    return `${BASE_URL}/${imageString}`;
  };

  // ============================================================
  // EXTRACT SEARCH RESULTS
  // ============================================================

  const extractSearchResults = (data) => {
    console.log(
      "SEARCH RESPONSE TYPE =>",
      typeof data
    );

    console.log(
      "SEARCH RESPONSE DATA =>",
      data
    );

    if (Array.isArray(data)) {
      return data;
    }

    if (
      !data ||
      typeof data !== "object"
    ) {
      return [];
    }

    if (Array.isArray(data.results)) {
      return data.results;
    }

    if (Array.isArray(data.foods)) {
      return data.foods;
    }

    if (Array.isArray(data.data)) {
      return data.data;
    }

    if (Array.isArray(data.items)) {
      return data.items;
    }

    if (Array.isArray(data.food_items)) {
      return data.food_items;
    }

    if (Array.isArray(data.fooditems)) {
      return data.fooditems;
    }

    if (
      Array.isArray(
        data.search_results
      )
    ) {
      return data.search_results;
    }

    return [];
  };

  // ============================================================
  // EXTRACT SUGGESTIONS
  // ============================================================

  const extractSuggestions = (data) => {
    if (Array.isArray(data)) {
      return data;
    }

    if (
      !data ||
      typeof data !== "object"
    ) {
      return [];
    }

    if (
      Array.isArray(data.suggestions)
    ) {
      return data.suggestions;
    }

    if (Array.isArray(data.data)) {
      return data.data;
    }

    if (Array.isArray(data.results)) {
      return data.results;
    }

    return [];
  };

  // ============================================================
  // SEARCH FOOD API
  // ============================================================

  const searchFood = async (
    searchQuery,
    showLoader = true
  ) => {
    const trimmedQuery =
      String(searchQuery || "").trim();

    if (!trimmedQuery) {
      setSearchResults([]);
      setIsLoading(false);
      return;
    }

    const requestId =
      ++searchRequestIdRef.current;

    try {
      if (showLoader) {
        setIsLoading(true);
      }

      const token =
        await getToken();

      const url =
        `${BASE_URL}/api/v1/search?query=` +
        encodeURIComponent(
          trimmedQuery
        );

      console.log(
        "===================================="
      );

      console.log(
        "SEARCH FOOD API"
      );

      console.log(
        "QUERY =>",
        trimmedQuery
      );

      console.log(
        "URL =>",
        url
      );

      console.log(
        "TOKEN EXISTS =>",
        !!token
      );

      console.log(
        "REQUEST ID =>",
        requestId
      );

      console.log(
        "===================================="
      );

      const response =
        await fetch(url, {
          method: "GET",

          headers: {
            Accept:
              "application/json",

            "Content-Type":
              "application/json",

            ...(token
              ? {
                  Authorization:
                    `Bearer ${token}`,
                }
              : {}),
          },
        });

      const responseText =
        await response.text();

      let data = {};

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch (error) {
        console.log(
          "SEARCH JSON PARSE ERROR =>",
          error
        );

        data = {};
      }

      console.log(
        "SEARCH STATUS =>",
        response.status
      );

      console.log(
        "SEARCH RESPONSE =>",
        data
      );

      // Ignore old API response.
      if (
        requestId !==
        searchRequestIdRef.current
      ) {
        console.log(
          "OLD SEARCH RESPONSE IGNORED =>",
          requestId
        );

        return;
      }

      if (!response.ok) {
        console.log(
          "SEARCH API FAILED =>",
          response.status,
          responseText
        );

        setSearchResults([]);

        return;
      }

      const results =
        extractSearchResults(data);

      console.log(
        "SEARCH RESULTS COUNT =>",
        results.length
      );

      console.log(
        "SEARCH RESULTS =>",
        results
      );

      setSearchResults(results);

      // Actual search results replace suggestions.
      setSuggestions([]);
      setShowSuggestions(false);
    } catch (error) {
      console.log(
        "SEARCH FOOD ERROR =>",
        error
      );

      if (
        requestId ===
        searchRequestIdRef.current
      ) {
        setSearchResults([]);
      }
    } finally {
      if (
        showLoader &&
        requestId ===
          searchRequestIdRef.current
      ) {
        setIsLoading(false);
      }
    }
  };

  // ============================================================
  // SEARCH SUGGESTIONS API
  // ============================================================

  const getSuggestions = async (
    searchQuery
  ) => {
    const trimmedQuery =
      String(searchQuery || "").trim();

    if (!trimmedQuery) {
      setSuggestions([]);
      setIsSuggestionsLoading(false);
      return;
    }

    const requestId =
      ++suggestionRequestIdRef.current;

    try {
      setIsSuggestionsLoading(true);

      const token =
        await getToken();

      const url =
        `${BASE_URL}/api/v1/search-suggestions?q=` +
        encodeURIComponent(
          trimmedQuery
        );

      console.log(
        "===================================="
      );

      console.log(
        "SEARCH SUGGESTIONS API"
      );

      console.log(
        "QUERY =>",
        trimmedQuery
      );

      console.log(
        "URL =>",
        url
      );

      console.log(
        "===================================="
      );

      const response =
        await fetch(url, {
          method: "GET",

          headers: {
            Accept:
              "application/json",

            "Content-Type":
              "application/json",

            ...(token
              ? {
                  Authorization:
                    `Bearer ${token}`,
                }
              : {}),
          },
        });

      const responseText =
        await response.text();

      let data = {};

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch (error) {
        console.log(
          "SUGGESTIONS JSON ERROR =>",
          error
        );

        data = {};
      }

      console.log(
        "SUGGESTIONS STATUS =>",
        response.status
      );

      console.log(
        "SUGGESTIONS RESPONSE =>",
        data
      );

      // Ignore old suggestion responses.
      if (
        requestId !==
        suggestionRequestIdRef.current
      ) {
        return;
      }

      if (!response.ok) {
        setSuggestions([]);
        return;
      }

      const result =
        extractSuggestions(data);

      console.log(
        "SUGGESTIONS COUNT =>",
        result.length
      );

      setSuggestions(result);
    } catch (error) {
      console.log(
        "SUGGESTIONS ERROR =>",
        error
      );

      if (
        requestId ===
        suggestionRequestIdRef.current
      ) {
        setSuggestions([]);
      }
    } finally {
      if (
        requestId ===
        suggestionRequestIdRef.current
      ) {
        setIsSuggestionsLoading(false);
      }
    }
  };

  // ============================================================
  // HANDLE SEARCH TEXT
  // ============================================================

  const handleSearchChange = (
    text
  ) => {
    setQuery(text);

    setShowSuggestions(true);

    if (searchTimeoutRef.current) {
      clearTimeout(
        searchTimeoutRef.current
      );
    }

    if (
      suggestionTimeoutRef.current
    ) {
      clearTimeout(
        suggestionTimeoutRef.current
      );
    }

    const trimmedText =
      String(text || "").trim();

    // EMPTY
    if (!trimmedText) {
      searchRequestIdRef.current +=
        1;

      suggestionRequestIdRef.current +=
        1;

      setSuggestions([]);
      setSearchResults([]);

      setIsLoading(false);
      setIsSuggestionsLoading(false);

      return;
    }

    // SUGGESTIONS
    suggestionTimeoutRef.current =
      setTimeout(() => {
        getSuggestions(
          trimmedText
        );
      }, 250);

    // SEARCH
    searchTimeoutRef.current =
      setTimeout(() => {
        searchFood(
          trimmedText,
          true
        );
      }, 450);
  };

  // ============================================================
  // KEYBOARD SEARCH
  // ============================================================

  const handleSubmitSearch = () => {
    const trimmedQuery =
      query.trim();

    if (!trimmedQuery) {
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(
        searchTimeoutRef.current
      );
    }

    if (
      suggestionTimeoutRef.current
    ) {
      clearTimeout(
        suggestionTimeoutRef.current
      );
    }

    setSuggestions([]);
    setShowSuggestions(false);

    Keyboard.dismiss();

    searchFood(
      trimmedQuery,
      true
    );
  };

  // ============================================================
  // SELECT SUGGESTION
  // ============================================================

  const selectSuggestion = (
    suggestion
  ) => {
    const selected =
      String(
        suggestion || ""
      ).trim();

    if (!selected) {
      return;
    }

    console.log(
      "SELECTED SUGGESTION =>",
      selected
    );

    if (searchTimeoutRef.current) {
      clearTimeout(
        searchTimeoutRef.current
      );
    }

    if (
      suggestionTimeoutRef.current
    ) {
      clearTimeout(
        suggestionTimeoutRef.current
      );
    }

    setQuery(selected);
    setSuggestions([]);
    setShowSuggestions(false);

    Keyboard.dismiss();

    searchFood(
      selected,
      true
    );
  };

  // ============================================================
  // CLEAR SEARCH
  // ============================================================

  const clearSearch = () => {
    if (searchTimeoutRef.current) {
      clearTimeout(
        searchTimeoutRef.current
      );
    }

    if (
      suggestionTimeoutRef.current
    ) {
      clearTimeout(
        suggestionTimeoutRef.current
      );
    }

    // Invalidate old API calls.
    searchRequestIdRef.current +=
      1;

    suggestionRequestIdRef.current +=
      1;

    setQuery("");
    setSuggestions([]);
    setSearchResults([]);

    setIsLoading(false);
    setIsSuggestionsLoading(false);

    setShowSuggestions(true);

    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  // ============================================================
  // REFRESH
  // ============================================================

  const onRefresh = async () => {
    const trimmedQuery =
      query.trim();

    if (!trimmedQuery) {
      return;
    }

    try {
      setRefreshing(true);

      await searchFood(
        trimmedQuery,
        false
      );
    } finally {
      setRefreshing(false);
    }
  };

  // ============================================================
  // OPEN DISH DETAIL
  // ============================================================

  const openDish = (item) => {
    console.log(
      "===================================="
    );

    console.log(
      "OPEN DISH"
    );

    console.log(
      "DISH OBJECT =>",
      item
    );

    console.log(
      "===================================="
    );

    try {
      router.push({
        pathname:
          "/Dish_detail_screen",

        params: {
          dish: JSON.stringify(
            item
          ),
        },
      });
    } catch (error) {
      console.log(
        "DISH NAVIGATION ERROR =>",
        error
      );
    }
  };

  // ============================================================
  // CLEANUP
  // ============================================================

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(
          searchTimeoutRef.current
        );
      }

      if (
        suggestionTimeoutRef.current
      ) {
        clearTimeout(
          suggestionTimeoutRef.current
        );
      }

      searchRequestIdRef.current +=
        1;

      suggestionRequestIdRef.current +=
        1;
    };
  }, []);

  // ============================================================
  // RENDER SUGGESTION
  // ============================================================

  const renderSuggestion = ({
    item,
    index,
  }) => {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        style={[
          styles.suggestionItem,
          {
            backgroundColor:
              colors.card,

            borderBottomColor:
              colors.border,

            paddingHorizontal:
              horizontalPadding,
          },
        ]}
        onPress={() =>
          selectSuggestion(item)
        }
      >
        <View
          style={[
            styles.suggestionIcon,
            {
              width: rs(36),
              height: rs(36),
              borderRadius: rs(10),

              backgroundColor:
                colors.iconBackground,

              marginRight: rs(12),
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={rs(18)}
            color={colors.orange}
          />
        </View>

        <Text
          style={[
            styles.suggestionText,
            {
              color: colors.text,
              fontSize: rs(14),
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {String(item)}
        </Text>

        <Ionicons
          name="arrow-up-outline"
          size={rs(18)}
          color={colors.muted}
          style={{
            flexShrink: 0,

            transform: [
              {
                rotate: "45deg",
              },
            ],
          }}
        />
      </TouchableOpacity>
    );
  };

  // ============================================================
  // RENDER FOOD
  // ============================================================

  const renderFood = ({
    item,
    index,
  }) => {
    const imageUrl =
      getImageUrl(
        item?.image ??
          item?.image_url ??
          item?.imageUrl ??
          item?.image_urls ??
          item?.food_image ??
          item?.food_photo ??
          item?.food_image_url ??
          item?.photo
      );

    const name =
      item?.name ??
      item?.food_name ??
      item?.title ??
      "Unnamed Dish";

    const price =
      item?.price ??
      item?.food_price ??
      item?.amount ??
      item?.selling_price ??
      0;

    const category =
      item?.category ??
      item?.food_category ??
      "";

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.foodCard,
          {
            backgroundColor:
              colors.card,

            borderColor:
              colors.border,

            padding: rs(10),

            borderRadius: rs(16),

            marginBottom: rs(12),
          },
        ]}
        onPress={() =>
          openDish(item)
        }
      >
        {/* IMAGE */}

        <View
          style={[
            styles.imageContainer,
            {
              width: rs(64),
              height: rs(64),
              borderRadius: rs(11),
            },
          ]}
        >
          {imageUrl ? (
            <Image
              source={{
                uri: imageUrl,
              }}
              style={
                styles.foodImage
              }
              resizeMode="cover"
              onError={(error) => {
                console.log(
                  "FOOD IMAGE ERROR =>",
                  error?.nativeEvent
                );
              }}
            />
          ) : (
            <View
              style={[
                styles.imagePlaceholder,
                {
                  backgroundColor:
                    colors.iconBackground,
                },
              ]}
            >
              <Ionicons
                name="fast-food-outline"
                size={rs(30)}
                color={colors.orange}
              />
            </View>
          )}
        </View>

        {/* INFO */}

        <View
          style={[
            styles.foodInfo,
            {
              paddingHorizontal:
                rs(12),
            },
          ]}
        >
          <Text
            style={[
              styles.foodName,
              {
                color: colors.text,
                fontSize: rs(15),
                lineHeight: rs(20),
              },
            ]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {String(name)}
          </Text>

          <Text
            style={[
              styles.foodPrice,
              {
                color:
                  colors.orange,

                marginTop: rs(7),
                fontSize: rs(14),
              },
            ]}
            numberOfLines={1}
          >
            ₹{String(price)}
          </Text>

          {category ? (
            <Text
              style={[
                styles.foodCategory,
                {
                  color:
                    colors.muted,

                  marginTop: rs(3),
                  fontSize: rs(11),
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {String(category)}
            </Text>
          ) : null}
        </View>

        {/* ARROW */}

        <View
          style={[
            styles.arrowContainer,
            {
              width: rs(34),
              height: rs(34),
              borderRadius: rs(10),

              backgroundColor:
                colors.iconBackground,
            },
          ]}
        >
          <Ionicons
            name="chevron-forward"
            size={rs(18)}
            color={
              colors.secondaryText
            }
          />
        </View>
      </TouchableOpacity>
    );
  };

  // ============================================================
  // EMPTY STATE
  // ============================================================

  const renderEmptyState = () => {
    const isSearching =
      query.trim().length > 0;

    return (
      <View
        style={[
          styles.emptyContainer,
          {
            paddingHorizontal:
              horizontalPadding * 2,
          },
        ]}
      >
        <Text
          style={[
            styles.emptyEmoji,
            {
              fontSize: rs(56),
            },
          ]}
        >
          🔍
        </Text>

        <Text
          style={[
            styles.emptyTitle,
            {
              color: colors.text,
              fontSize: rs(16),
              marginTop: rs(16),
            },
          ]}
        >
          {isSearching
            ? "No results found"
            : "Start typing to search..."}
        </Text>

        {isSearching ? (
          <Text
            style={[
              styles.emptySubtitle,
              {
                color:
                  colors.muted,

                marginTop: rs(8),
                fontSize: rs(13),
                lineHeight: rs(20),
              },
            ]}
          >
            Try searching for another
            dish, chef, or cuisine
          </Text>
        ) : null}
      </View>
    );
  };

  // ============================================================
  // MAIN UI
  // ============================================================

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor:
            colors.background,
        },
      ]}
      edges={[
        "top",
        "left",
        "right",
      ]}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor:
              colors.background,
          },
        ]}
      >
        <StatusBar
          barStyle={
            isDarkMode
              ? "light-content"
              : "dark-content"
          }
          backgroundColor={
            colors.background
          }
        />

        {/* ====================================================== */}
        {/* HEADER */}
        {/* ====================================================== */}

        <View
          style={[
            styles.header,
            {
              paddingHorizontal:
                horizontalPadding,

              paddingTop: rs(8),
              paddingBottom: rs(10),

              gap: rs(10),
            },
          ]}
        >
          {/* BACK BUTTON */}

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Keyboard.dismiss();
              router.back();
            }}
            style={[
              styles.backButton,
              {
                width: rs(42),
                height: rs(42),
                borderRadius: rs(14),

                backgroundColor:
                  colors.iconBackground,
              },
            ]}
          >
            <Ionicons
              name="arrow-back"
              size={rs(20)}
              color={colors.text}
            />
          </TouchableOpacity>

          {/* SEARCH INPUT */}

          <View
            style={[
              styles.searchContainer,
              {
                backgroundColor:
                  colors.input,

                borderColor:
                  colors.border,

                height: rs(48),

                borderRadius: rs(15),

                paddingLeft: rs(12),
                paddingRight: rs(4),
              },
            ]}
          >
            <Ionicons
              name="search"
              size={rs(21)}
              color={colors.orange}
              style={{
                marginRight: rs(8),
                flexShrink: 0,
              }}
            />

            <TextInput
              ref={
                searchInputRef
              }
              style={[
                styles.searchInput,
                {
                  color:
                    colors.text,

                  fontSize: rs(14),

                  height: rs(48),
                },
              ]}
              value={query}
              onChangeText={
                handleSearchChange
              }
              placeholder="Search dishes, chefs, cuisines..."
              placeholderTextColor={
                colors.muted
              }
              autoFocus={true}
              returnKeyType="search"
              onSubmitEditing={
                handleSubmitSearch
              }
              autoCorrect={false}
              autoCapitalize="none"
              numberOfLines={1}
              ellipsizeMode="tail"
            />

            {/* CLEAR */}

            {query.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={
                  clearSearch
                }
                style={[
                  styles.clearButton,
                  {
                    width: rs(38),
                    height: rs(40),
                  },
                ]}
              >
                <Ionicons
                  name="close"
                  size={rs(18)}
                  color={
                    colors.secondaryText
                  }
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* ====================================================== */}
        {/* CONTENT */}
        {/* ====================================================== */}

        {isLoading ? (
          <View
            style={
              styles.loadingContainer
            }
          >
            <ActivityIndicator
              size="large"
              color={
                colors.orange
              }
            />

            <Text
              style={[
                styles.loadingText,
                {
                  color:
                    colors.secondaryText,

                  marginTop: rs(12),
                  fontSize: rs(14),
                },
              ]}
            >
              Searching...
            </Text>
          </View>
        ) : query.trim().length ===
          0 ? (
          renderEmptyState()
        ) : showSuggestions &&
          suggestions.length > 0 ? (
          /* ==================================================== */
          /* SUGGESTIONS */
          /* ==================================================== */

          <FlatList
            data={suggestions}
            keyExtractor={(
              item,
              index
            ) =>
              `${String(
                item
              )}-${index}`
            }
            renderItem={
              renderSuggestion
            }
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={
              false
            }
            contentContainerStyle={{
              paddingBottom: rs(30),
            }}
            ListHeaderComponent={
              <View
                style={[
                  styles.suggestionHeader,
                  {
                    height: rs(48),

                    paddingHorizontal:
                      horizontalPadding,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.suggestionHeaderText,
                    {
                      color:
                        colors.secondaryText,

                      fontSize: rs(13),
                    },
                  ]}
                >
                  Suggestions
                </Text>

                {isSuggestionsLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={
                      colors.orange
                    }
                  />
                ) : null}
              </View>
            }
          />
        ) : searchResults.length ===
          0 ? (
          /* ==================================================== */
          /* NO RESULTS */
          /* ==================================================== */

          renderEmptyState()
        ) : (
          /* ==================================================== */
          /* SEARCH RESULTS */
          /* ==================================================== */

          <FlatList
            data={
              searchResults
            }
            keyExtractor={(
              item,
              index
            ) =>
              String(
                item?.id ??
                  item?.food_id ??
                  item?._id ??
                  index
              )
            }
            renderItem={
              renderFood
            }
            showsVerticalScrollIndicator={
              false
            }
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.resultsContainer,
              {
                paddingHorizontal:
                  horizontalPadding,

                paddingBottom: rs(30),
              },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={
                  refreshing
                }
                onRefresh={
                  onRefresh
                }
                tintColor={
                  colors.orange
                }
                colors={[
                  colors.orange,
                ]}
              />
            }
            ListHeaderComponent={
              <View
                style={[
                  styles.resultsHeader,
                  {
                    marginBottom:
                      rs(14),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resultsTitle,
                    {
                      color:
                        colors.text,

                      fontSize: rs(17),
                    },
                  ]}
                  numberOfLines={1}
                >
                  Search Results
                </Text>

                <Text
                  style={[
                    styles.resultsCount,
                    {
                      color:
                        colors.secondaryText,

                      fontSize: rs(12),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {
                    searchResults.length
                  }{" "}
                  {
                    searchResults.length ===
                    1
                      ? "result"
                      : "results"
                  }
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  container: {
    flex: 1,

    minWidth: 0,
  },

  // ============================================================
  // HEADER
  // ============================================================

  header: {
    width: "100%",

    flexDirection: "row",
    alignItems: "center",

    minWidth: 0,
  },

  backButton: {
    flexShrink: 0,

    alignItems: "center",
    justifyContent: "center",
  },

  // ============================================================
  // SEARCH
  // ============================================================

  searchContainer: {
    flex: 1,

    minWidth: 0,

    flexDirection: "row",
    alignItems: "center",

    borderWidth: 1,
  },

  searchInput: {
    flex: 1,

    minWidth: 0,

    paddingVertical: 0,
    paddingHorizontal: 0,

    includeFontPadding: false,
  },

  clearButton: {
    flexShrink: 0,

    alignItems: "center",
    justifyContent: "center",
  },

  // ============================================================
  // LOADING
  // ============================================================

  loadingContainer: {
    flex: 1,

    alignItems: "center",
    justifyContent: "center",

    paddingHorizontal: 24,
  },

  loadingText: {},

  // ============================================================
  // EMPTY
  // ============================================================

  emptyContainer: {
    flex: 1,

    alignItems: "center",
    justifyContent: "center",
  },

  emptyEmoji: {
    textAlign: "center",
  },

  emptyTitle: {
    fontWeight: "600",

    textAlign: "center",
  },

  emptySubtitle: {
    textAlign: "center",

    maxWidth: 500,
  },

  // ============================================================
  // SUGGESTIONS
  // ============================================================

  suggestionHeader: {
    width: "100%",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    minWidth: 0,
  },

  suggestionHeaderText: {
    fontWeight: "600",

    flexShrink: 1,
  },

  suggestionItem: {
    width: "100%",

    minHeight: 58,

    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth:
      StyleSheet.hairlineWidth,

    minWidth: 0,
  },

  suggestionIcon: {
    flexShrink: 0,

    alignItems: "center",
    justifyContent: "center",
  },

  suggestionText: {
    flex: 1,

    minWidth: 0,

    fontWeight: "500",

    flexShrink: 1,
  },

  // ============================================================
  // RESULTS
  // ============================================================

  resultsContainer: {
    flexGrow: 1,
  },

  resultsHeader: {
    width: "100%",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    minWidth: 0,
  },

  resultsTitle: {
    fontWeight: "700",

    flexShrink: 1,

    marginRight: 10,
  },

  resultsCount: {
    flexShrink: 0,
  },

  // ============================================================
  // FOOD CARD
  // ============================================================

  foodCard: {
    width: "100%",

    minHeight: 84,

    flexDirection: "row",
    alignItems: "center",

    borderWidth: 1,

    minWidth: 0,

    shadowColor: "#000000",

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.05,
    shadowRadius: 7,

    elevation: 2,
  },

  imageContainer: {
    flexShrink: 0,

    overflow: "hidden",
  },

  foodImage: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholder: {
    flex: 1,

    alignItems: "center",
    justifyContent: "center",
  },

  // ============================================================
  // FOOD INFO
  // ============================================================

  foodInfo: {
    flex: 1,

    minWidth: 0,

    flexShrink: 1,
  },

  foodName: {
    fontWeight: "600",

    flexShrink: 1,
  },

  foodPrice: {
    fontWeight: "700",

    flexShrink: 0,
  },

  foodCategory: {
    flexShrink: 1,
  },

  // ============================================================
  // ARROW
  // ============================================================

  arrowContainer: {
    flexShrink: 0,

    alignItems: "center",
    justifyContent: "center",
  },
});

export default SearchScreen;