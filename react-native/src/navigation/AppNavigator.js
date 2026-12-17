import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import DashboardScreen from '../screens/DashboardScreen';
import ProductListScreen from '../screens/ProductListScreen';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import AddProductScreen from '../screens/AddProductScreen';
import EditProductScreen from '../screens/EditProductScreen';
import CategoryListScreen from '../screens/CategoryListScreen';
import InventoryScreen from '../screens/InventoryScreen';
import { colors } from '../utils/theme';

const Tab = createBottomTabNavigator();
const ProductsStack = createNativeStackNavigator();

function ProductsNavigator() {
  return (
    <ProductsStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}
    >
      <ProductsStack.Screen
        name="ProductList"
        component={ProductListScreen}
        options={{ title: 'Products' }}
      />
      <ProductsStack.Screen
        name="ProductDetails"
        component={ProductDetailsScreen}
        options={{ title: 'Product Details' }}
      />
      <ProductsStack.Screen
        name="AddProduct"
        component={AddProductScreen}
        options={{ title: 'Add Product' }}
      />
      <ProductsStack.Screen
        name="EditProduct"
        component={EditProductScreen}
        options={{ title: 'Edit Product' }}
      />
    </ProductsStack.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          tabBarIcon: ({ color, size }) => {
            const icons = {
              DashboardTab: 'grid-outline',
              ProductsTab: 'cube-outline',
              CategoriesTab: 'pricetags-outline',
              InventoryTab: 'layers-outline',
            };
            return <Ionicons name={icons[route.name]} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="DashboardTab"
          component={DashboardScreen}
          options={{ title: 'Dashboard' }}
        />
        <Tab.Screen
          name="ProductsTab"
          component={ProductsNavigator}
          options={{ title: 'Products', headerShown: false }}
        />
        <Tab.Screen
          name="CategoriesTab"
          component={CategoryListScreen}
          options={{ title: 'Categories' }}
        />
        <Tab.Screen
          name="InventoryTab"
          component={InventoryScreen}
          options={{ title: 'Inventory' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
