Start
  |
  v
Connect PAX A35 to WiFi network
  (via Settings > Network & Internet > WiFi)
  |
  v
Connect POS system to SAME WiFi network (same subnet)
  |
  v
Retrieve PAX A35 IP address from terminal settings
  |
  v
Use PAX A35 SDK in your POS application
  - Connect to PAX A35 device via its IP address over WiFi
  - Initiate payment request on PAX terminal via SDK
  - Receive transaction data from PAX device via SDK callbacks
  |
  v
POS backend sends payment details & transaction info
to OrangePay payment gateway API
  |
  v
OrangePay processes payment
  |
  v
OrangePay sends payment confirmation to POS backend
  |
  v
POS backend notifies POS app of payment status
  |
  v
POS app displays success/failure & prints receipt
  |
  v
End
