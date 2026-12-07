-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_main_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'main_admin' AND is_active = TRUE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_my_temple_id()
RETURNS UUID AS $$
  SELECT ta.temple_id
  FROM public.temple_admins ta
  JOIN public.profiles p ON p.id = ta.profile_id
  WHERE ta.profile_id = auth.uid()
    AND ta.is_active = TRUE
    AND p.role = 'temple_admin'
    AND p.is_active = TRUE
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_temple_admin_of(p_temple_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.temple_admins ta
    JOIN public.profiles p ON p.id = ta.profile_id
    WHERE ta.profile_id = auth.uid()
      AND ta.temple_id = p_temple_id
      AND ta.is_active = TRUE
      AND p.role = 'temple_admin'
      AND p.is_active = TRUE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Grant schema and table privileges to anon, authenticated, and service_role (RLS enforces row-level access)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temple_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prasadam_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_rescheduling_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_main_admin());
CREATE POLICY "Temple admins can view profiles of customers who booked at their temple" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.customer_id = profiles.id AND public.is_temple_admin_of(b.temple_id)
    )
  );
CREATE POLICY "Users can update own basic profile" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "Main admin can manage all profiles" ON public.profiles
  FOR ALL USING (public.is_main_admin()) WITH CHECK (public.is_main_admin());

-- TEMPLES policies
CREATE POLICY "Public can view active temples" ON public.temples
  FOR SELECT USING (is_active = TRUE OR public.is_main_admin() OR public.is_temple_admin_of(id));
CREATE POLICY "Main admin can manage temples" ON public.temples
  FOR ALL USING (public.is_main_admin()) WITH CHECK (public.is_main_admin());
CREATE POLICY "Temple admin can update own temple settings" ON public.temples
  FOR UPDATE USING (public.is_temple_admin_of(id)) WITH CHECK (public.is_temple_admin_of(id));

-- TEMPLE ADMINS policies
CREATE POLICY "Main admin and self can view temple_admins" ON public.temple_admins
  FOR SELECT USING (public.is_main_admin() OR profile_id = auth.uid());
CREATE POLICY "Main admin can manage temple_admins" ON public.temple_admins
  FOR ALL USING (public.is_main_admin()) WITH CHECK (public.is_main_admin());

-- PRASADAM ITEMS policies
CREATE POLICY "Public can view prasadam of active temples" ON public.prasadam_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.temples t WHERE t.id = temple_id AND t.is_active = TRUE)
    OR public.is_main_admin()
    OR public.is_temple_admin_of(temple_id)
  );
CREATE POLICY "Temple admin and main admin can manage prasadam" ON public.prasadam_items
  FOR ALL USING (public.is_main_admin() OR public.is_temple_admin_of(temple_id))
  WITH CHECK (public.is_main_admin() OR public.is_temple_admin_of(temple_id));

-- CARTS & CART ITEMS policies
CREATE POLICY "Customers manage own cart" ON public.carts
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());
CREATE POLICY "Customers manage own cart items" ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.customer_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.customer_id = auth.uid())
  );

-- TIME SLOTS policies
CREATE POLICY "Anyone can view time slots of active temples" ON public.time_slots
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.temples t WHERE t.id = temple_id AND t.is_active = TRUE)
    OR public.is_main_admin()
    OR public.is_temple_admin_of(temple_id)
  );
CREATE POLICY "Temple admin and main admin can manage time slots" ON public.time_slots
  FOR ALL USING (public.is_main_admin() OR public.is_temple_admin_of(temple_id))
  WITH CHECK (public.is_main_admin() OR public.is_temple_admin_of(temple_id));

-- BOOKINGS policies
CREATE POLICY "Customers view own bookings" ON public.bookings
  FOR SELECT USING (
    customer_id = auth.uid()
    OR public.is_main_admin()
    OR public.is_temple_admin_of(temple_id)
  );
CREATE POLICY "Temple admin and main admin update bookings" ON public.bookings
  FOR UPDATE USING (public.is_main_admin() OR public.is_temple_admin_of(temple_id))
  WITH CHECK (public.is_main_admin() OR public.is_temple_admin_of(temple_id));

-- BOOKING ITEMS policies
CREATE POLICY "Authorized users view booking items" ON public.booking_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR public.is_main_admin() OR public.is_temple_admin_of(b.temple_id))
    )
  );

-- RESCHEDULING HISTORY policies
CREATE POLICY "Authorized users view rescheduling history" ON public.booking_rescheduling_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR public.is_main_admin() OR public.is_temple_admin_of(b.temple_id))
    )
  );

-- PAYMENTS policies
CREATE POLICY "Authorized users view payments" ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR public.is_main_admin() OR public.is_temple_admin_of(b.temple_id))
    )
  );

-- VERIFICATION TOKENS policies
CREATE POLICY "Authorized users view verification tokens" ON public.booking_verification_tokens
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR public.is_main_admin() OR public.is_temple_admin_of(b.temple_id))
    )
  );

-- NOTIFICATIONS policies
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid() OR public.is_main_admin());
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- INVENTORY TRANSACTIONS policies
CREATE POLICY "Admins view inventory transactions" ON public.inventory_transactions
  FOR SELECT USING (
    public.is_main_admin()
    OR EXISTS (
      SELECT 1 FROM public.prasadam_items pi
      WHERE pi.id = prasadam_id AND public.is_temple_admin_of(pi.temple_id)
    )
  );

-- Storage bucket for temple and prasadam images
INSERT INTO storage.buckets (id, name, public)
VALUES ('temple-media', 'temple-media', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read temple-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'temple-media');

CREATE POLICY "Authenticated admins upload temple-media" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'temple-media'
    AND (
      public.is_main_admin()
      OR EXISTS (SELECT 1 FROM public.temple_admins WHERE profile_id = auth.uid() AND is_active = TRUE)
    )
  );

CREATE POLICY "Authenticated admins delete temple-media" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'temple-media'
    AND (
      public.is_main_admin()
      OR EXISTS (SELECT 1 FROM public.temple_admins WHERE profile_id = auth.uid() AND is_active = TRUE)
    )
  );

-- ============================================================================
-- ATOMIC RPC 1: Create Prasadam Booking with Slot Reservation & Stock Locking
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_prasadam_booking(
  p_customer_id UUID,
  p_temple_id UUID,
  p_time_slot_id UUID,
  p_payment_method TEXT,
  p_items JSONB,
  p_notes TEXT DEFAULT NULL,
  p_clear_cart BOOLEAN DEFAULT TRUE
)
RETURNS JSONB AS $$
DECLARE
  v_slot RECORD;
  v_temple RECORD;
  v_item JSONB;
  v_prasadam RECORD;
  v_qty INTEGER;
  v_total NUMERIC(10, 2) := 0;
  v_booking_id UUID;
  v_booking_ref TEXT;
  v_raw_token TEXT;
  v_token_hash TEXT;
BEGIN
  IF p_payment_method NOT IN ('COD', 'ONLINE_QR') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one prasadam item is required';
  END IF;

  -- Check temple is active
  SELECT * INTO v_temple FROM public.temples WHERE id = p_temple_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Temple is not active or does not exist';
  END IF;

  -- Lock time slot row to prevent concurrent overbooking
  SELECT * INTO v_slot
  FROM public.time_slots
  WHERE id = p_time_slot_id AND temple_id = p_temple_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected time slot does not belong to this temple';
  END IF;

  IF v_slot.is_closed THEN
    RAISE EXCEPTION 'Selected time slot is closed';
  END IF;

  IF v_slot.booked_count >= v_slot.max_capacity THEN
    RAISE EXCEPTION 'Selected time slot is already full';
  END IF;

  IF (v_slot.slot_date::timestamp + v_slot.end_time) < (NOW() AT TIME ZONE 'Asia/Kolkata') THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past';
  END IF;

  -- Reserve capacity
  UPDATE public.time_slots
  SET booked_count = booked_count + 1
  WHERE id = p_time_slot_id;

  -- Generate unique booking reference and verification token
  v_booking_ref := 'PRAS-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 6));
  v_raw_token := encode(gen_random_bytes(24), 'hex');
  v_token_hash := encode(digest(v_raw_token, 'sha256'), 'hex');

  -- Insert booking shell (total updated after item calculation)
  INSERT INTO public.bookings (
    booking_reference,
    customer_id,
    temple_id,
    time_slot_id,
    original_time_slot_id,
    collection_date,
    collection_start_time,
    collection_end_time,
    total_amount,
    payment_method,
    payment_status,
    booking_status,
    notes
  ) VALUES (
    v_booking_ref,
    p_customer_id,
    p_temple_id,
    p_time_slot_id,
    p_time_slot_id,
    v_slot.slot_date,
    v_slot.start_time,
    v_slot.end_time,
    0,
    p_payment_method,
    'PENDING',
    'CONFIRMED',
    p_notes
  ) RETURNING id INTO v_booking_id;

  -- Validate and insert each item using authoritative DB prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT * INTO v_prasadam
    FROM public.prasadam_items
    WHERE id = (v_item->>'prasadam_id')::UUID
      AND temple_id = p_temple_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Prasadam item not found for this temple';
    END IF;

    IF NOT v_prasadam.is_available THEN
      RAISE EXCEPTION 'Prasadam item "%" is currently unavailable', v_prasadam.name;
    END IF;

    IF v_qty > v_prasadam.max_order_quantity THEN
      RAISE EXCEPTION 'Quantity for "%" exceeds maximum allowed (%)', v_prasadam.name, v_prasadam.max_order_quantity;
    END IF;

    IF v_prasadam.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for "%"', v_prasadam.name;
    END IF;

    UPDATE public.prasadam_items
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_prasadam.id;

    INSERT INTO public.inventory_transactions (
      prasadam_id, booking_id, change_amount, reason, created_by
    ) VALUES (
      v_prasadam.id, v_booking_id, -v_qty, 'BOOKING_RESERVED', p_customer_id
    );

    INSERT INTO public.booking_items (
      booking_id, prasadam_id, prasadam_name, unit_price, quantity, subtotal
    ) VALUES (
      v_booking_id, v_prasadam.id, v_prasadam.name, v_prasadam.price, v_qty, v_prasadam.price * v_qty
    );

    v_total := v_total + (v_prasadam.price * v_qty);
  END LOOP;

  -- Update authoritative total
  UPDATE public.bookings SET total_amount = v_total WHERE id = v_booking_id;

  -- Create payment record
  INSERT INTO public.payments (
    booking_id, amount, payment_method, payment_status
  ) VALUES (
    v_booking_id, v_total, p_payment_method, 'PENDING'
  );

  -- Create unique verification token
  INSERT INTO public.booking_verification_tokens (
    booking_id, token_hash, raw_token
  ) VALUES (
    v_booking_id, v_token_hash, v_raw_token
  );

  -- Create notification
  INSERT INTO public.notifications (
    user_id, booking_id, type, title, message
  ) VALUES (
    p_customer_id,
    v_booking_id,
    'BOOKING_CONFIRMED',
    'Booking Confirmed: ' || v_booking_ref,
    'Your prasadam booking at ' || v_temple.name || ' is scheduled for ' || v_slot.slot_date || '.'
  );

  -- Clear customer cart if requested
  IF p_clear_cart THEN
    DELETE FROM public.cart_items
    WHERE cart_id IN (SELECT id FROM public.carts WHERE customer_id = p_customer_id);
  END IF;

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_reference', v_booking_ref,
    'total_amount', v_total,
    'raw_token', v_raw_token
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ATOMIC RPC 2: Confirm Online QR Payment
-- ============================================================================
CREATE OR REPLACE FUNCTION public.confirm_online_qr_payment(
  p_booking_id UUID,
  p_customer_id UUID,
  p_transaction_ref TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_booking RECORD;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id AND customer_id = p_customer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.payment_method <> 'ONLINE_QR' THEN
    RAISE EXCEPTION 'Booking does not use online QR payment';
  END IF;

  IF v_booking.payment_status = 'PAID' THEN
    RETURN jsonb_build_object('status', 'PAID', 'booking_id', p_booking_id);
  END IF;

  UPDATE public.bookings
  SET payment_status = 'PAID'
  WHERE id = p_booking_id;

  UPDATE public.payments
  SET payment_status = 'PAID',
      transaction_reference = p_transaction_ref,
      paid_at = NOW()
  WHERE booking_id = p_booking_id;

  INSERT INTO public.notifications (
    user_id, booking_id, type, title, message
  ) VALUES (
    p_customer_id,
    p_booking_id,
    'PAYMENT_CONFIRMED',
    'Payment Confirmed: ' || v_booking.booking_reference,
    'Your payment reference ' || p_transaction_ref || ' has been recorded.'
  );

  RETURN jsonb_build_object('status', 'PAID', 'booking_id', p_booking_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ATOMIC RPC 3: Verify & Complete Booking at Temple Counter
-- ============================================================================
CREATE OR REPLACE FUNCTION public.verify_and_complete_booking(
  p_token TEXT,
  p_admin_id UUID,
  p_mark_cod_paid BOOLEAN DEFAULT FALSE
)
RETURNS JSONB AS $$
DECLARE
  v_token_rec RECORD;
  v_booking RECORD;
  v_admin_temple_id UUID;
BEGIN
  SELECT temple_id INTO v_admin_temple_id
  FROM public.temple_admins
  WHERE profile_id = p_admin_id AND is_active = TRUE;

  IF v_admin_temple_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: user is not an active temple admin';
  END IF;

  SELECT * INTO v_token_rec
  FROM public.booking_verification_tokens
  WHERE raw_token = p_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR code: booking verification token not found';
  END IF;

  IF v_token_rec.is_used THEN
    RAISE EXCEPTION 'QR code already redeemed at %', v_token_rec.used_at;
  END IF;

  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = v_token_rec.booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated booking not found';
  END IF;

  IF v_booking.temple_id <> v_admin_temple_id THEN
    RAISE EXCEPTION 'This booking belongs to a different temple';
  END IF;

  IF v_booking.booking_status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Booking has already been collected';
  END IF;

  IF v_booking.booking_status = 'CANCELLED' THEN
    RAISE EXCEPTION 'Booking was cancelled and cannot be collected';
  END IF;

  IF v_booking.booking_status = 'MISSED' THEN
    RAISE EXCEPTION 'Booking slot was missed and no future slot was assigned. Please reschedule manually.';
  END IF;

  IF v_booking.payment_status <> 'PAID' THEN
    IF v_booking.payment_method = 'COD' AND p_mark_cod_paid THEN
      UPDATE public.bookings SET payment_status = 'PAID' WHERE id = v_booking.id;
      UPDATE public.payments
      SET payment_status = 'PAID', confirmed_by = p_admin_id, paid_at = NOW()
      WHERE booking_id = v_booking.id;
    ELSE
      RAISE EXCEPTION 'Payment is pending. Confirm COD payment at the counter before completing collection.';
    END IF;
  END IF;

  UPDATE public.booking_verification_tokens
  SET is_used = TRUE, used_at = NOW()
  WHERE id = v_token_rec.id;

  UPDATE public.bookings
  SET booking_status = 'COMPLETED',
      verified_by = p_admin_id,
      collected_at = NOW()
  WHERE id = v_booking.id;

  INSERT INTO public.notifications (
    user_id, booking_id, type, title, message
  ) VALUES (
    v_booking.customer_id,
    v_booking.id,
    'COLLECTION_COMPLETED',
    'Prasadam Collected: ' || v_booking.booking_reference,
    'Your prasadam order was collected successfully.'
  );

  RETURN jsonb_build_object(
    'booking_id', v_booking.id,
    'booking_reference', v_booking.booking_reference,
    'booking_status', 'COMPLETED',
    'collected_at', NOW()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ATOMIC RPC 4: Process Missed Bookings & Auto-Reschedule
-- ============================================================================
CREATE OR REPLACE FUNCTION public.process_missed_bookings()
RETURNS JSONB AS $$
DECLARE
  v_rec RECORD;
  v_next_slot RECORD;
  v_results JSONB := '[]'::JSONB;
  v_now_ist TIMESTAMP := (NOW() AT TIME ZONE 'Asia/Kolkata');
BEGIN
  FOR v_rec IN
    SELECT b.*, t.grace_period_minutes, t.name AS temple_name, p.email AS customer_email, p.full_name AS customer_name
    FROM public.bookings b
    JOIN public.temples t ON t.id = b.temple_id
    JOIN public.profiles p ON p.id = b.customer_id
    WHERE b.booking_status IN ('CONFIRMED', 'RESCHEDULED')
      AND (b.collection_date::timestamp + b.collection_end_time + (t.grace_period_minutes || ' minutes')::INTERVAL) < v_now_ist
    FOR UPDATE OF b SKIP LOCKED
  LOOP
    -- Find next available future slot for the same temple
    SELECT * INTO v_next_slot
    FROM public.time_slots ts
    WHERE ts.temple_id = v_rec.temple_id
      AND ts.is_closed = FALSE
      AND ts.booked_count < ts.max_capacity
      AND (ts.slot_date::timestamp + ts.start_time) > v_now_ist
      AND ts.id <> v_rec.time_slot_id
    ORDER BY ts.slot_date ASC, ts.start_time ASC
    LIMIT 1
    FOR UPDATE OF ts SKIP LOCKED;

    IF FOUND THEN
      UPDATE public.time_slots
      SET booked_count = booked_count + 1
      WHERE id = v_next_slot.id;

      UPDATE public.bookings
      SET booking_status = 'RESCHEDULED',
          time_slot_id = v_next_slot.id,
          collection_date = v_next_slot.slot_date,
          collection_start_time = v_next_slot.start_time,
          collection_end_time = v_next_slot.end_time,
          reschedule_count = reschedule_count + 1
      WHERE id = v_rec.id;

      INSERT INTO public.booking_rescheduling_history (
        booking_id,
        previous_slot_id,
        new_slot_id,
        previous_date,
        previous_start_time,
        previous_end_time,
        new_date,
        new_start_time,
        new_end_time,
        reason,
        rescheduled_by
      ) VALUES (
        v_rec.id,
        v_rec.time_slot_id,
        v_next_slot.id,
        v_rec.collection_date,
        v_rec.collection_start_time,
        v_rec.collection_end_time,
        v_next_slot.slot_date,
        v_next_slot.start_time,
        v_next_slot.end_time,
        'Missed collection window after ' || v_rec.grace_period_minutes || ' min grace period',
        'SYSTEM'
      );

      INSERT INTO public.notifications (
        user_id, booking_id, type, title, message
      ) VALUES (
        v_rec.customer_id,
        v_rec.id,
        'BOOKING_RESCHEDULED',
        'Slot Rescheduled: ' || v_rec.booking_reference,
        'Your missed slot was automatically rescheduled to ' || v_next_slot.slot_date || ' (' || v_next_slot.start_time || ' - ' || v_next_slot.end_time || ').'
      );

      v_results := v_results || jsonb_build_object(
        'booking_id', v_rec.id,
        'booking_reference', v_rec.booking_reference,
        'status', 'RESCHEDULED',
        'customer_email', v_rec.customer_email,
        'customer_name', v_rec.customer_name,
        'temple_name', v_rec.temple_name,
        'previous_date', v_rec.collection_date,
        'previous_start_time', v_rec.collection_start_time,
        'new_date', v_next_slot.slot_date,
        'new_start_time', v_next_slot.start_time,
        'new_end_time', v_next_slot.end_time
      );
    ELSE
      -- No future slot available; mark as MISSED for manual temple admin handling
      UPDATE public.bookings
      SET booking_status = 'MISSED'
      WHERE id = v_rec.id;

      INSERT INTO public.notifications (
        user_id, booking_id, type, title, message
      ) VALUES (
        v_rec.customer_id,
        v_rec.id,
        'BOOKING_MISSED',
        'Slot Missed: ' || v_rec.booking_reference,
        'Your collection slot expired and no upcoming slots were available. Please contact the temple counter.'
      );

      v_results := v_results || jsonb_build_object(
        'booking_id', v_rec.id,
        'booking_reference', v_rec.booking_reference,
        'status', 'MISSED',
        'customer_email', v_rec.customer_email,
        'customer_name', v_rec.customer_name,
        'temple_name', v_rec.temple_name
      );
    END IF;
  END LOOP;

  RETURN v_results;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ATOMIC RPC 5: Manual Reschedule by Temple Admin
-- ============================================================================
CREATE OR REPLACE FUNCTION public.manual_reschedule_booking(
  p_booking_id UUID,
  p_new_slot_id UUID,
  p_admin_id UUID,
  p_reason TEXT DEFAULT 'Manually rescheduled by temple admin'
)
RETURNS JSONB AS $$
DECLARE
  v_booking RECORD;
  v_new_slot RECORD;
BEGIN
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.temple_admins
    WHERE profile_id = p_admin_id AND temple_id = v_booking.temple_id AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Unauthorized to reschedule this booking';
  END IF;

  IF v_booking.booking_status IN ('COMPLETED', 'CANCELLED') THEN
    RAISE EXCEPTION 'Cannot reschedule a completed or cancelled booking';
  END IF;

  SELECT * INTO v_new_slot
  FROM public.time_slots
  WHERE id = p_new_slot_id AND temple_id = v_booking.temple_id
  FOR UPDATE;

  IF NOT FOUND OR v_new_slot.is_closed OR v_new_slot.booked_count >= v_new_slot.max_capacity THEN
    RAISE EXCEPTION 'Selected target slot is unavailable or full';
  END IF;

  UPDATE public.time_slots SET booked_count = booked_count + 1 WHERE id = v_new_slot.id;

  INSERT INTO public.booking_rescheduling_history (
    booking_id, previous_slot_id, new_slot_id,
    previous_date, previous_start_time, previous_end_time,
    new_date, new_start_time, new_end_time,
    reason, rescheduled_by
  ) VALUES (
    v_booking.id, v_booking.time_slot_id, v_new_slot.id,
    v_booking.collection_date, v_booking.collection_start_time, v_booking.collection_end_time,
    v_new_slot.slot_date, v_new_slot.start_time, v_new_slot.end_time,
    p_reason, 'TEMPLE_ADMIN'
  );

  UPDATE public.bookings
  SET booking_status = 'RESCHEDULED',
      time_slot_id = v_new_slot.id,
      collection_date = v_new_slot.slot_date,
      collection_start_time = v_new_slot.start_time,
      collection_end_time = v_new_slot.end_time,
      reschedule_count = reschedule_count + 1
  WHERE id = v_booking.id;

  RETURN jsonb_build_object('booking_id', v_booking.id, 'status', 'RESCHEDULED');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
