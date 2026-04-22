import React, { useCallback, useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Alert,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

const COLORS = {
  primary: "#A7F286",
  secondary: "#4FAF7E",
  dark: "#000000",
  white: "#FFFFFF",
  gray900: "#111827",
  gray700: "#374151",
  gray600: "#4B5563",
  gray500: "#6B7280",
  gray300: "#D1D5DB",
  heroBg: "#E8F5E9",
  pageBg: "#FAFAFA"
};

const FOOTER_LINKS = {
  "About Us": "https://example.com/about",
  Careers: "https://example.com/careers",
  Press: "https://example.com/press",
  "Help Center": "https://example.com/help",
  "Contact Us": "mailto:hello@traveo.com",
  "Cancellation Policy": "https://example.com/cancellation-policy",
  "Terms of Service": "https://example.com/terms",
  "Privacy Policy": "https://example.com/privacy",
  "Cookie Settings": "https://example.com/cookies",
  Instagram: "https://instagram.com",
  "Twitter/X": "https://x.com",
  LinkedIn: "https://linkedin.com"
};

const CATEGORY_RESULTS = {
  Hotels: [
    { id: 101, name: "Azure Bay Resort", price: "$240/night", rating: "4.8" },
    { id: 102, name: "The Skyline Suites", price: "$310/night", rating: "4.9" },
    { id: 103, name: "Serenity Palm Hotel", price: "$190/night", rating: "4.7" }
  ],
  Destinations: [
    { id: 201, name: "Kyoto Heritage District", price: "From $160/night", rating: "4.8" },
    { id: 202, name: "Santorini Cliff Escape", price: "From $280/night", rating: "4.9" },
    { id: 203, name: "Banff Alpine Retreat", price: "From $210/night", rating: "4.7" }
  ],
  Experiences: [
    { id: 301, name: "Sunset Yacht Dinner", price: "$120/person", rating: "4.9" },
    { id: 302, name: "Private City Art Walk", price: "$75/person", rating: "4.8" },
    { id: 303, name: "Mountain Spa Escape", price: "$140/person", rating: "4.7" }
  ],
  Offers: [
    { id: 401, name: "3-Night Weekend Bundle", price: "Save 25%", rating: "4.8" },
    { id: 402, name: "Family Summer Package", price: "Kids stay free", rating: "4.9" },
    { id: 403, name: "Business Smart Stay", price: "Save 18%", rating: "4.7" }
  ]
};

const STORAGE_KEYS = {
  loggedInEmail: "traveo_logged_in_email",
  activeCategory: "traveo_active_category",
  favorites: "traveo_favorites",
  searchResults: "traveo_search_results"
};

function showMessage(title, message) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

async function openExternalUrl(url) {
  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) {
    showMessage("Cannot open link", "This link is not supported on your device.");
    return;
  }

  await Linking.openURL(url);
}

function NavBar({ onBookNowPress, onLogoPress, onNavItemPress, onLoginPress, isLoggedIn, onLogoutPress, favoriteCount }) {
  const navItems = ["Hotels", "Destinations", "Experiences", "Offers"];

  return (
    <View style={styles.navBar}>
      <Pressable style={styles.logoRow} onPress={onLogoPress}>
        <Text style={styles.logoText}>Traveo</Text>
        <View style={styles.logoBadge}>
          <Text style={styles.logoArrow}>↗</Text>
        </View>
      </Pressable>

      <View style={styles.navLinksRow}>
        {navItems.map((item) => (
          <Pressable key={item} onPress={() => onNavItemPress(item)}>
            <Text style={styles.navLinkText}>{item}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.navActions}>
        <View style={styles.favoritesChip}>
          <Text style={styles.favoritesChipText}>Saved {favoriteCount}</Text>
        </View>
        {isLoggedIn ? (
          <Pressable onPress={onLogoutPress}>
            <Text style={styles.loginText}>Log out</Text>
          </Pressable>
        ) : (
          <Pressable onPress={onLoginPress}>
            <Text style={styles.loginText}>Log in</Text>
          </Pressable>
        )}
        <Pressable style={styles.bookButton} onPress={onBookNowPress}>
          <Text style={styles.bookButtonText}>Book Now</Text>
        </Pressable>
      </View>
    </View>
  );
}

function FooterLinkColumn({ title, links, onLinkPress }) {
  return (
    <View style={styles.footerColumn}>
      <Text style={styles.footerHeading}>{title}</Text>
      {links.map((link) => (
        <Pressable key={link} onPress={() => onLinkPress(link)}>
          <Text style={styles.footerLink}>{link}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function SearchCard({ onSearch }) {
  const locationOptions = ["Toronto", "Vancouver", "New York", "Paris", "Tokyo", "Bali"];
  const dateOptions = ["Apr 25 - Apr 28", "May 01 - May 05", "May 10 - May 14", "Flexible dates"];
  const guestOptions = ["1 guest", "2 guests", "3 guests", "4+ guests"];

  const [location, setLocation] = useState("");
  const [dates, setDates] = useState("");
  const [guests, setGuests] = useState("");
  const [openDropdown, setOpenDropdown] = useState(null);

  const renderDropdown = (label, value, placeholder, options, onChange, keyName, isLast = false) => (
    <View style={[styles.searchField, isLast && styles.searchFieldLast]}>
      <Text style={styles.searchLabel}>{label}</Text>
      <Pressable style={styles.dropdownButton} onPress={() => setOpenDropdown((prev) => (prev === keyName ? null : keyName))}>
        <Text style={[styles.dropdownValue, !value && styles.dropdownPlaceholder]}>{value || placeholder}</Text>
        <Text style={styles.dropdownArrow}>{openDropdown === keyName ? "▴" : "▾"}</Text>
      </Pressable>
      {openDropdown === keyName && (
        <View style={styles.dropdownMenu}>
          {options.map((option) => (
            <Pressable
              key={option}
              style={styles.dropdownOption}
              onPress={() => {
                onChange(option);
                setOpenDropdown(null);
              }}
            >
              <Text style={styles.dropdownOptionText}>{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  const handleSearch = () => {
    if (!location.trim()) {
      showMessage("Location missing", "Please add a destination before searching.");
      return;
    }

    onSearch({
      location: location.trim(),
      dates: dates.trim() || "Flexible",
      guests: guests.trim() || "1 guest"
    });
  };

  return (
    <View style={styles.searchCard}>
      {renderDropdown("Location", location, "Where are you going?", locationOptions, setLocation, "location")}
      {renderDropdown("Dates", dates, "Add dates", dateOptions, setDates, "dates")}
      {renderDropdown("Guests", guests, "Add guests", guestOptions, setGuests, "guests", true)}
      <Pressable style={styles.searchButton} onPress={handleSearch}>
        <Text style={styles.searchButtonIcon}>⌕</Text>
      </Pressable>
    </View>
  );
}

function HeroSection({ onSearch, onLayout, onTopRatedPress }) {
  return (
    <View style={styles.heroSection} onLayout={onLayout}>
      <Text style={styles.tags}>LUXURY  •  COMFORT  •  EXPERIENCE</Text>
      <Text style={styles.heroTitle}>Find your{"\n"}perfect stay.</Text>
      <Text style={styles.heroSubtitle}>
        Discover extraordinary hotels, curated experiences, and unforgettable destinations worldwide.
      </Text>
      <SearchCard onSearch={onSearch} />

      <View style={styles.imageWrapper}>
        <Image
          source={{ uri: "https://storage.googleapis.com/uxpilot-auth.appspot.com/f7cd42a827-5c4ff177845aad473885.png" }}
          style={styles.heroImage}
        />
        <LinearGradient colors={["transparent", "rgba(0,0,0,0.45)"]} style={styles.imageFade} />
        <Pressable style={styles.floatingCard} onPress={onTopRatedPress}>
          <Text style={styles.floatingTitle}>Top Rated</Text>
          <Text style={styles.floatingValue}>4.9/5.0</Text>
          <Text style={styles.floatingText}>Based on 10,000+ guest reviews worldwide.</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Footer({ onContactPress, onBrandPress, onLayout, onFooterLinkPress }) {
  const footerData = [
    { title: "Company", links: ["About Us", "Careers", "Press"] },
    { title: "Support", links: ["Help Center", "Contact Us", "Cancellation Policy"] },
    { title: "Legal", links: ["Terms of Service", "Privacy Policy", "Cookie Settings"] },
    { title: "Social", links: ["Instagram", "Twitter/X", "LinkedIn"] }
  ];

  return (
    <View style={styles.footer} onLayout={onLayout}>
      <Text style={styles.footerTitle}>Your journey to exceptional stays begins here.</Text>
      <Pressable style={styles.contactButton} onPress={onContactPress}>
        <Text style={styles.contactButtonText}>Get in Touch</Text>
      </Pressable>
      <View style={styles.footerLinksGrid}>
        {footerData.map((group) => (
          <FooterLinkColumn key={group.title} title={group.title} links={group.links} onLinkPress={onFooterLinkPress} />
        ))}
      </View>
      <Pressable onPress={onBrandPress}>
        <Text style={styles.footerBrand}>Traveo</Text>
      </Pressable>
      <Text style={styles.footerCopy}>© 2024 Traveo. All rights reserved.</Text>
    </View>
  );
}

function SplashPage({ onEnterExperience }) {
  const [isEnterHovered, setIsEnterHovered] = useState(false);

  return (
    <View style={styles.splashRoot}>
      <ImageBackground
        source={{ uri: "https://storage.googleapis.com/uxpilot-auth.appspot.com/0eb9835c55-57d56dfcd2189fde9c06.png" }}
        style={styles.splashHero}
      >
        <View style={styles.splashOverlay} />
        <View style={styles.splashHeader}>
          <View style={styles.splashBrandRow}>
            <Text style={styles.splashAnchor}>⚓</Text>
            <Text style={styles.splashHeaderText}>Grand Leisure Corp.</Text>
          </View>
          <View style={styles.splashHeaderNav}>
            <Text style={styles.splashHeaderLink}>Residences</Text>
            <Text style={styles.splashHeaderLink}>Experiences</Text>
            <Text style={styles.splashHeaderLink}>Dining</Text>
          </View>
        </View>

        <View style={styles.splashCenter}>
          <Text style={styles.splashTitle}>GRAND{"\n"}LEISURE</Text>
          <Text style={styles.splashTagline}>A Life of Leisure Requires You Look the Part.</Text>
          <View style={[styles.splashEnterOuter, isEnterHovered && styles.splashEnterOuterHover]}>
            <Pressable
              style={[styles.splashEnterButton, isEnterHovered && styles.splashEnterButtonHover]}
              onPress={onEnterExperience}
              onHoverIn={() => setIsEnterHovered(true)}
              onHoverOut={() => setIsEnterHovered(false)}
            >
              <Text style={[styles.splashEnterText, isEnterHovered && styles.splashEnterTextHover]}>Enter Experience</Text>
              <Text style={[styles.splashEnterArrow, isEnterHovered && styles.splashEnterArrowHover]}>→</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.splashDiscover}>
          <Text style={styles.splashDiscoverText}>Discover</Text>
          <Text style={styles.splashDiscoverArrow}>⌄</Text>
        </View>
      </ImageBackground>
    </View>
  );
}

export default function App() {
  const scrollViewRef = useRef(null);
  const [sectionY, setSectionY] = useState({ hero: 0, footer: 0 });
  const [isLoginVisible, setIsLoginVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loggedInEmail, setLoggedInEmail] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasEnteredExperience, setHasEnteredExperience] = useState(false);

  useEffect(() => {
    const hydrateAppState = async () => {
      try {
        const entries = await AsyncStorage.multiGet([
          STORAGE_KEYS.loggedInEmail,
          STORAGE_KEYS.activeCategory,
          STORAGE_KEYS.favorites,
          STORAGE_KEYS.searchResults
        ]);

        const storageMap = Object.fromEntries(entries);

        if (storageMap[STORAGE_KEYS.loggedInEmail]) {
          setLoggedInEmail(storageMap[STORAGE_KEYS.loggedInEmail]);
        }

        if (storageMap[STORAGE_KEYS.activeCategory]) {
          setActiveCategory(storageMap[STORAGE_KEYS.activeCategory]);
        }

        if (storageMap[STORAGE_KEYS.favorites]) {
          setFavorites(JSON.parse(storageMap[STORAGE_KEYS.favorites]));
        }

        if (storageMap[STORAGE_KEYS.searchResults]) {
          setSearchResults(JSON.parse(storageMap[STORAGE_KEYS.searchResults]));
        }
      } catch (_error) {
        showMessage("Storage warning", "Could not restore saved state. Starting with a fresh session.");
      } finally {
        setIsHydrated(true);
      }
    };

    hydrateAppState();
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.loggedInEmail, loggedInEmail);
  }, [isHydrated, loggedInEmail]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.activeCategory, activeCategory);
  }, [activeCategory, isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites, isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.searchResults, JSON.stringify(searchResults));
  }, [isHydrated, searchResults]);

  const scrollToSection = useCallback((sectionKey) => {
    const y = sectionY[sectionKey] ?? 0;
    scrollViewRef.current?.scrollTo({ y, animated: true });
  }, [sectionY]);

  const handleSearch = useCallback((searchQuery) => {
    const categoryKey = CATEGORY_RESULTS[activeCategory] ? activeCategory : "Hotels";
    const generatedResults = CATEGORY_RESULTS[categoryKey].map((item) => ({
      ...item,
      destination: searchQuery.location
    }));

    setSearchResults(generatedResults);
    showMessage(
      "Search started",
      `Category: ${categoryKey}\nDestination: ${searchQuery.location}\nDates: ${searchQuery.dates}\nGuests: ${searchQuery.guests}`
    );
  }, [activeCategory]);

  const handleContactPress = useCallback(async () => {
    const mailtoLink = "mailto:hello@traveo.com?subject=Booking%20Inquiry";
    const canOpen = await Linking.canOpenURL(mailtoLink);
    if (!canOpen) {
      showMessage("Unable to open email", "Please contact us at hello@traveo.com.");
      return;
    }

    await Linking.openURL(mailtoLink);
  }, []);

  const handleNavItemPress = useCallback((item) => {
    setActiveCategory(item);
    scrollToSection("hero");
    setSearchResults([]);
    showMessage("Category selected", `Now browsing: ${item}. Run a search to load tailored results.`);
  }, [scrollToSection]);

  const handleBookNowPress = useCallback(() => {
    scrollToSection("hero");
    showMessage("Booking ready", `Booking mode enabled for ${activeCategory} stays.`);
  }, [activeCategory, scrollToSection]);

  const handleFooterLinkPress = useCallback(async (link) => {
    const url = FOOTER_LINKS[link];
    if (!url) {
      showMessage("Missing link", "This link is not configured yet.");
      return;
    }

    await openExternalUrl(url);
  }, []);

  const handleLoginPress = useCallback(() => {
    setIsLoginVisible(true);
  }, []);

  const handleTopRatedPress = useCallback(() => {
    setActiveCategory("Hotels");
    scrollToSection("hero");
    showMessage("Top rated hotels", "Filtered to top-rated hotel experiences.");
  }, [scrollToSection]);

  const toggleFavorite = useCallback((result) => {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === result.id);
      if (exists) {
        return prev.filter((item) => item.id !== result.id);
      }
      return [...prev, result];
    });
  }, []);

  const handleLoginSubmit = useCallback(() => {
    if (!email.trim() || !password.trim()) {
      showMessage("Incomplete form", "Please enter both email and password.");
      return;
    }

    const trimmedEmail = email.trim();
    setLoggedInEmail(trimmedEmail);
    showMessage("Welcome back", `Logged in as ${trimmedEmail}`);
    setIsLoginVisible(false);
    setPassword("");
  }, [email, password]);

  const closeLoginModal = useCallback(() => {
    setIsLoginVisible(false);
  }, []);

  const handleLogout = useCallback(() => {
    setLoggedInEmail("");
    setEmail("");
    setPassword("");
    showMessage("Signed out", "You are now logged out.");
  }, []);

  const setHeroPosition = useCallback((event) => {
    setSectionY((prev) => ({ ...prev, hero: event.nativeEvent.layout.y }));
  }, []);

  const setFooterPosition = useCallback((event) => {
    setSectionY((prev) => ({ ...prev, footer: event.nativeEvent.layout.y }));
  }, []);

  if (!hasEnteredExperience) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <SplashPage onEnterExperience={() => setHasEnteredExperience(true)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView ref={scrollViewRef} contentContainerStyle={styles.page}>
        <NavBar
          onBookNowPress={handleBookNowPress}
          onLogoPress={() => scrollViewRef.current?.scrollTo({ y: 0, animated: true })}
          onNavItemPress={handleNavItemPress}
          onLoginPress={handleLoginPress}
          isLoggedIn={Boolean(loggedInEmail)}
          onLogoutPress={handleLogout}
          favoriteCount={favorites.length}
        />
        {Boolean(loggedInEmail) && (
          <View style={styles.sessionBanner}>
            <Text style={styles.sessionBannerText}>Signed in as {loggedInEmail}</Text>
          </View>
        )}
        <HeroSection onSearch={handleSearch} onLayout={setHeroPosition} onTopRatedPress={handleTopRatedPress} />
        <View style={styles.activeCategoryBadge}>
          <Text style={styles.activeCategoryLabel}>Active Category</Text>
          <Text style={styles.activeCategoryValue}>{activeCategory}</Text>
        </View>
        {searchResults.length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsTitle}>Recommended stays</Text>
            {searchResults.map((result) => (
              <View key={result.id} style={styles.resultCard}>
                <Pressable onPress={() => showMessage("Hotel selected", `${result.name}\n${result.price} • ${result.rating} stars`)}>
                  <Text style={styles.resultName}>{result.name}</Text>
                  <Text style={styles.resultMeta}>{result.price}</Text>
                  <Text style={styles.resultMeta}>{result.rating} stars • {result.destination}</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={() => toggleFavorite(result)}>
                  <Text style={styles.saveButtonText}>
                    {favorites.some((favorite) => favorite.id === result.id) ? "Saved" : "Save"}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
        {favorites.length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsTitle}>Saved stays</Text>
            {favorites.map((item) => (
              <View key={`saved-${item.id}`} style={styles.savedCard}>
                <Text style={styles.resultName}>{item.name}</Text>
                <Text style={styles.resultMeta}>{item.price} • {item.rating} stars</Text>
              </View>
            ))}
          </View>
        )}
        <Footer
          onContactPress={handleContactPress}
          onBrandPress={() => scrollToSection("footer")}
          onLayout={setFooterPosition}
          onFooterLinkPress={handleFooterLinkPress}
        />
      </ScrollView>

      <Modal animationType="fade" transparent visible={isLoginVisible} onRequestClose={closeLoginModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log in to Traveo</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Email address"
              placeholderTextColor={COLORS.gray500}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Password"
              placeholderTextColor={COLORS.gray500}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalGhostButton} onPress={closeLoginModal}>
                <Text style={styles.modalGhostButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalPrimaryButton} onPress={handleLoginSubmit}>
                <Text style={styles.modalPrimaryButtonText}>Continue</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBg
  },
  splashRoot: {
    flex: 1,
    backgroundColor: "#FAF8F5"
  },
  splashHero: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-start"
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(29,45,68,0.35)"
  },
  splashHeader: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  splashBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  splashAnchor: {
    color: "#FAF8F5",
    fontSize: 16
  },
  splashHeaderText: {
    color: "#FAF8F5",
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    fontWeight: "500"
  },
  splashHeaderNav: {
    flexDirection: "row",
    gap: 10
  },
  splashHeaderLink: {
    color: "#FAF8F5",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1
  },
  splashCenter: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 36,
    alignItems: "center"
  },
  splashTitle: {
    color: "#FAF8F5",
    fontSize: 78,
    lineHeight: 86,
    fontWeight: "700",
    fontStyle: "italic",
    letterSpacing: 1.2,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10
  },
  splashTagline: {
    marginTop: 12,
    color: "#F4F1EA",
    textTransform: "uppercase",
    letterSpacing: 3.4,
    textAlign: "center",
    fontSize: 12
  },
  splashEnterOuter: {
    marginTop: 24,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.34)",
    borderRadius: 999,
    padding: 6
  },
  splashEnterOuterHover: {
    backgroundColor: "rgba(255,255,255,0.26)",
    borderColor: "rgba(255,255,255,0.58)",
    transform: [{ scale: 1.03 }]
  },
  splashEnterButton: {
    backgroundColor: "#F2EFEA",
    borderWidth: 1,
    borderColor: "rgba(29,45,68,0.28)",
    borderRadius: 999,
    minWidth: 230,
    paddingHorizontal: 30,
    paddingVertical: 13,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6
  },
  splashEnterButtonHover: {
    backgroundColor: "#FAF7F2",
    transform: [{ translateY: -1 }],
    shadowOpacity: 0.3,
    shadowRadius: 10
  },
  splashEnterText: {
    color: "#1D2D44",
    fontSize: 16,
    fontWeight: "600",
    fontStyle: "italic",
    letterSpacing: 0.2
  },
  splashEnterTextHover: {
    letterSpacing: 0.35
  },
  splashEnterArrow: {
    color: "#1D2D44",
    fontSize: 16,
    fontWeight: "700",
    transform: [{ translateX: 0 }]
  },
  splashEnterArrowHover: {
    transform: [{ translateX: 5 }]
  },
  splashDiscover: {
    position: "absolute",
    bottom: 18,
    width: "100%",
    alignItems: "center"
  },
  splashDiscoverText: {
    color: "rgba(250,248,245,0.85)",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 2
  },
  splashDiscoverArrow: {
    color: "rgba(250,248,245,0.85)",
    fontSize: 16
  },
  splashStorySection: {
    paddingHorizontal: 24,
    paddingVertical: 30,
    backgroundColor: "#E8E1D5",
    gap: 14
  },
  splashStoryGrid: {
    gap: 14
  },
  splashStoryCol: {
    gap: 10
  },
  splashStoryTitle: {
    color: "#1D2D44",
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "700",
    fontStyle: "italic"
  },
  splashStoryText: {
    color: "rgba(29,45,68,0.85)",
    fontSize: 15,
    lineHeight: 24
  },
  splashStoryHighlight: {
    color: "#1D2D44",
    fontWeight: "600",
    lineHeight: 24
  },
  splashFeaturesSection: {
    backgroundColor: "#FAF8F5",
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 14
  },
  splashFeaturesTitle: {
    color: "#1D2D44",
    fontSize: 32,
    fontStyle: "italic",
    fontWeight: "700",
    textAlign: "center"
  },
  splashFeaturesGrid: {
    gap: 12
  },
  splashFeatureCard: {
    backgroundColor: "#F4F1EA",
    borderWidth: 1,
    borderColor: "#1D2D44",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    gap: 8
  },
  splashFeatureIcon: {
    fontSize: 30
  },
  splashFeatureTitle: {
    color: "#1D2D44",
    fontSize: 22,
    fontStyle: "italic",
    fontWeight: "700"
  },
  splashFeatureBody: {
    color: "rgba(29,45,68,0.8)",
    textAlign: "center",
    lineHeight: 21
  },
  splashFeatureCta: {
    color: "#1D2D44",
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontSize: 12,
    fontWeight: "700"
  },
  splashLocationSection: {
    backgroundColor: "#E8E1D5",
    paddingHorizontal: 20,
    paddingVertical: 28
  },
  splashLocationImage: {
    width: "100%",
    height: 320,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1D2D44",
    marginBottom: 16
  },
  splashLocationOverline: {
    color: "#427AA1",
    textTransform: "uppercase",
    letterSpacing: 1.8,
    fontSize: 12,
    fontWeight: "600"
  },
  splashLocationTitle: {
    marginTop: 6,
    color: "#1D2D44",
    fontSize: 36,
    lineHeight: 40,
    fontStyle: "italic",
    fontWeight: "700"
  },
  splashLocationBody: {
    marginTop: 10,
    color: "rgba(29,45,68,0.85)",
    lineHeight: 24,
    fontSize: 15
  },
  splashNewsletterRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  splashNewsletterInput: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: "#1D2D44",
    paddingVertical: 10,
    color: "#1D2D44"
  },
  splashNewsletterButton: {
    borderBottomWidth: 1,
    borderBottomColor: "#1D2D44",
    paddingHorizontal: 10,
    paddingVertical: 10
  },
  splashNewsletterButtonText: {
    color: "#1D2D44"
  },
  splashFooter: {
    backgroundColor: "#1D2D44",
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: "center",
    gap: 10
  },
  splashFooterBrand: {
    color: "#FAF8F5",
    fontSize: 18,
    fontStyle: "italic",
    fontWeight: "700"
  },
  splashFooterLinks: {
    color: "rgba(250,248,245,0.8)",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    textAlign: "center"
  },
  splashContinueButton: {
    marginTop: 6,
    backgroundColor: "#1D2D44",
    borderWidth: 1,
    borderColor: "rgba(250,248,245,0.4)",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10
  },
  splashContinueText: {
    color: "#FAF8F5",
    fontWeight: "600"
  },
  page: {
    paddingBottom: 40
  },
  activeCategoryBadge: {
    marginHorizontal: 20,
    marginVertical: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    padding: 14
  },
  activeCategoryLabel: {
    color: COLORS.gray500,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "700"
  },
  activeCategoryValue: {
    color: COLORS.dark,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 4
  },
  sessionBanner: {
    marginHorizontal: 20,
    marginTop: 10,
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  sessionBannerText: {
    color: "#14532D",
    fontWeight: "600"
  },
  resultsSection: {
    marginHorizontal: 20,
    marginBottom: 10,
    gap: 10
  },
  resultsTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.dark
  },
  resultCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    gap: 8
  },
  resultName: {
    fontSize: 16,
    color: COLORS.dark,
    fontWeight: "700"
  },
  resultMeta: {
    fontSize: 14,
    color: COLORS.gray600
  },
  saveButton: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  saveButtonText: {
    color: COLORS.gray700,
    fontWeight: "600",
    fontSize: 13
  },
  savedCard: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 12,
    padding: 12,
    gap: 3
  },
  navBar: {
    backgroundColor: "rgba(232,245,233,0.95)",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  navLinksRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  navLinkText: {
    fontSize: 14,
    color: COLORS.gray700,
    fontWeight: "500"
  },
  navActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  favoritesChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  favoritesChipText: {
    color: COLORS.gray700,
    fontSize: 12,
    fontWeight: "600"
  },
  loginText: {
    fontSize: 14,
    color: COLORS.dark,
    fontWeight: "500"
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  logoText: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.dark
  },
  logoBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: COLORS.dark,
    alignItems: "center",
    justifyContent: "center"
  },
  logoArrow: {
    fontSize: 13,
    color: COLORS.dark
  },
  bookButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  bookButtonText: {
    color: COLORS.white,
    fontWeight: "600"
  },
  heroSection: {
    backgroundColor: COLORS.heroBg,
    padding: 20,
    gap: 16
  },
  tags: {
    fontSize: 12,
    color: COLORS.gray600,
    fontWeight: "600",
    letterSpacing: 1
  },
  heroTitle: {
    fontSize: 52,
    lineHeight: 56,
    color: COLORS.dark,
    fontWeight: "800"
  },
  heroSubtitle: {
    fontSize: 18,
    lineHeight: 28,
    color: COLORS.gray600,
    maxWidth: 560
  },
  searchCard: {
    marginTop: 8,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    gap: 12
  },
  searchField: {
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    paddingBottom: 10
  },
  searchFieldLast: {
    borderBottomWidth: 0,
    paddingBottom: 0
  },
  searchLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    color: COLORS.gray500,
    fontWeight: "700",
    letterSpacing: 1
  },
  searchInput: {
    marginTop: 6,
    fontSize: 16,
    color: COLORS.dark,
    fontWeight: "500"
  },
  dropdownButton: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF"
  },
  dropdownValue: {
    fontSize: 15,
    color: COLORS.dark,
    fontWeight: "500"
  },
  dropdownPlaceholder: {
    color: COLORS.gray500,
    fontWeight: "400"
  },
  dropdownArrow: {
    fontSize: 12,
    color: COLORS.gray600
  },
  dropdownMenu: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    overflow: "hidden"
  },
  dropdownOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6"
  },
  dropdownOptionText: {
    fontSize: 14,
    color: COLORS.gray700
  },
  searchButton: {
    alignSelf: "flex-end",
    backgroundColor: COLORS.primary,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center"
  },
  searchButtonIcon: {
    color: COLORS.dark,
    fontSize: 22
  },
  imageWrapper: {
    marginTop: 8,
    borderRadius: 28,
    overflow: "hidden",
    minHeight: 420,
    position: "relative"
  },
  heroImage: {
    width: "100%",
    height: 420
  },
  imageFade: {
    ...StyleSheet.absoluteFillObject
  },
  floatingCard: {
    position: "absolute",
    left: 16,
    bottom: 16,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 18,
    padding: 16,
    width: 220
  },
  floatingTitle: {
    color: COLORS.gray500,
    fontWeight: "600",
    fontSize: 12
  },
  floatingValue: {
    color: COLORS.dark,
    fontWeight: "800",
    fontSize: 26,
    marginTop: 2
  },
  floatingText: {
    color: COLORS.gray600,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18
  },
  footer: {
    backgroundColor: COLORS.secondary,
    padding: 24,
    gap: 14
  },
  footerLinksGrid: {
    marginTop: 12,
    gap: 16
  },
  footerColumn: {
    gap: 8
  },
  footerHeading: {
    color: COLORS.dark,
    fontWeight: "700",
    fontSize: 15
  },
  footerLink: {
    color: "rgba(0,0,0,0.75)",
    fontSize: 14
  },
  footerTitle: {
    color: COLORS.dark,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "800",
    maxWidth: 700
  },
  contactButton: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.dark,
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14
  },
  contactButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600"
  },
  footerBrand: {
    marginTop: 16,
    fontSize: 44,
    fontWeight: "800",
    color: COLORS.dark
  },
  footerCopy: {
    color: "rgba(0,0,0,0.55)",
    fontSize: 13
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    gap: 12
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.dark
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.dark
  },
  modalActions: {
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10
  },
  modalGhostButton: {
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  modalGhostButtonText: {
    color: COLORS.gray700,
    fontWeight: "600"
  },
  modalPrimaryButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  modalPrimaryButtonText: {
    color: COLORS.white,
    fontWeight: "600"
  }
});
