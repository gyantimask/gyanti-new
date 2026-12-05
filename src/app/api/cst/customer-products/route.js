import { executeQuery } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customer_id');

    console.log('🔍 API Called with URL:', request.url);
    console.log('👤 Customer ID from params:', customerId);

    if (!customerId) {
      return NextResponse.json({ 
        success: false, 
        message: 'Missing customer ID' 
      }, { status: 400 });
    }

    console.log('🛍️ Fetching products for customer:', customerId);

    // Step 1: First get customer's data and allowed product IDs
    const customerQuery = `SELECT id, name, product FROM customers WHERE id = ?`;
    const customerResult = await executeQuery(customerQuery, [customerId]);
    
    console.log('📋 Customer query result:', customerResult);

    if (customerResult.length === 0) {
      return NextResponse.json({ 
        success: false, 
        message: 'Customer not found' 
      }, { status: 404 });
    }

    const customerData = customerResult[0];
    console.log('👤 Customer found:', customerData);

    // Check if customer has products assigned
    if (!customerData.product || customerData.product.trim() === '') {
      console.log('ℹ️ No products assigned to customer - product column is empty');
      
      // If no products in customer table, fetch ONLY 4 specific products for requests
      const specificProductsQuery = `
        SELECT 
          p.id, 
          p.pname as product_name,
          p.id as product_id
        FROM products p
        WHERE p.id IN (2, 3, 4, 5)
        ORDER BY p.id
      `;
      
      const specificProductsData = await executeQuery(specificProductsQuery);
      console.log('📦 Specific products for requests:', specificProductsData);

      return NextResponse.json({ 
        success: true, 
        products: specificProductsData || [],
        count: specificProductsData.length,
        message: 'Using 4 specific products for requests'
      });
    }

    // Convert comma separated product IDs to array
    const allowedProductIds = customerData.product.split(',').map(id => id.trim()).filter(id => id !== '');
    console.log('📋 Allowed product IDs for customer:', allowedProductIds);

    if (allowedProductIds.length === 0) {
      console.log('ℹ️ No valid product IDs found after processing');
      
      // Fallback to 4 specific products (not all products)
      const specificProductsQuery = `
        SELECT 
          p.id, 
          p.pname as product_name,
          p.id as product_id
        FROM products p
        WHERE p.id IN (2, 3, 4, 5)
        ORDER BY p.id
      `;
      
      const specificProductsData = await executeQuery(specificProductsQuery);
      
      return NextResponse.json({ 
        success: true, 
        products: specificProductsData || [],
        count: specificProductsData.length,
        message: 'Using 4 specific products (no valid product IDs)'
      });
    }

    // Step 2: Fetch products (not sub-products) based on customer's allowed product IDs
    const productsQuery = `
      SELECT 
        p.id, 
        p.pname as product_name,
        p.id as product_id
      FROM products p
      WHERE p.id IN (${allowedProductIds.map(() => '?').join(',')})
      ORDER BY p.pname
    `;
    
    console.log('🔍 Products query:', productsQuery);
    console.log('📊 Query parameters:', allowedProductIds);
    
    let productsData = await executeQuery(productsQuery, allowedProductIds);
    console.log('✅ Filtered products data:', productsData);

    // Many customers still carry old product IDs (e.g. "6,7,13") that no longer exist in
    // the products table, which left the Create Request dropdown empty. Treat that the
    // same as "no products assigned" and offer the 4 request products.
    if (!productsData || productsData.length === 0) {
      console.log('ℹ️ None of the assigned product IDs exist - falling back to 4 request products');
      productsData = await executeQuery(`
        SELECT p.id, p.pname as product_name, p.id as product_id
        FROM products p
        WHERE p.id IN (2, 3, 4, 5)
        ORDER BY p.id
      `);
    }

    return NextResponse.json({ 
      success: true, 
      products: productsData || [],
      count: productsData.length,
      customerProductIds: allowedProductIds, // for debugging
      customerName: customerData.name
    });

  } catch (error) {
    console.error("❌ Customer Products API Error:", error);
    return NextResponse.json({ 
      success: false, 
      message: 'Server error: ' + error.message 
    }, { status: 500 });
  }
}