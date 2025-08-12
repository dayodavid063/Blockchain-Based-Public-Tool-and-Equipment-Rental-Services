;; Damage Assessment Contract
;; Manages fair assessment of equipment damage and repair costs

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u500))
(define-constant ERR-ASSESSMENT-NOT-FOUND (err u501))
(define-constant ERR-DISPUTE-NOT-FOUND (err u502))
(define-constant ERR-INVALID-INPUT (err u503))
(define-constant ERR-ASSESSMENT-FINALIZED (err u504))
(define-constant ERR-INSUFFICIENT-PAYMENT (err u505))

;; Data Variables
(define-data-var next-assessment-id uint u1)
(define-data-var next-dispute-id uint u1)
(define-data-var assessment-fee uint u100000) ;; 0.1 STX in microSTX
(define-data-var dispute-fee uint u500000) ;; 0.5 STX in microSTX

;; Data Maps
(define-map damage-assessments
  { assessment-id: uint }
  {
    equipment-id: uint,
    renter: principal,
    owner: principal,
    assessor: principal,
    damage-description: (string-ascii 500),
    damage-severity: (string-ascii 20),
    repair-cost: uint,
    assessment-date: uint,
    photos-hash: (string-ascii 64),
    status: (string-ascii 20)
  }
)

(define-map certified-assessors
  { assessor: principal }
  {
    name: (string-ascii 100),
    certification-date: uint,
    specializations: (list 10 (string-ascii 50)),
    completed-assessments: uint,
    rating: uint,
    status: (string-ascii 20)
  }
)

(define-map dispute-cases
  { dispute-id: uint }
  {
    assessment-id: uint,
    disputing-party: principal,
    dispute-reason: (string-ascii 500),
    original-cost: uint,
    disputed-cost: uint,
    arbitrator: principal,
    filing-date: uint,
    resolution-date: uint,
    final-cost: uint,
    status: (string-ascii 20)
  }
)

(define-map payment-records
  { assessment-id: uint }
  {
    amount-due: uint,
    amount-paid: uint,
    payment-date: uint,
    payment-status: (string-ascii 20)
  }
)

;; Read-only functions
(define-read-only (get-assessment (assessment-id uint))
  (map-get? damage-assessments { assessment-id: assessment-id })
)

(define-read-only (get-assessor-info (assessor principal))
  (map-get? certified-assessors { assessor: assessor })
)

(define-read-only (get-dispute (dispute-id uint))
  (map-get? dispute-cases { dispute-id: dispute-id })
)

(define-read-only (get-payment-record (assessment-id uint))
  (map-get? payment-records { assessment-id: assessment-id })
)

(define-read-only (is-assessment-paid (assessment-id uint))
  (match (get-payment-record assessment-id)
    payment-data
    (and
      (is-eq (get payment-status payment-data) "paid")
      (>= (get amount-paid payment-data) (get amount-due payment-data))
    )
    false
  )
)

(define-read-only (get-assessment-fee)
  (var-get assessment-fee)
)

(define-read-only (get-dispute-fee)
  (var-get dispute-fee)
)

;; Public functions
(define-public (register-assessor (name (string-ascii 100)) (specializations (list 10 (string-ascii 50))))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (> (len name) u0) ERR-INVALID-INPUT)

    (map-set certified-assessors
      { assessor: tx-sender }
      {
        name: name,
        certification-date: block-height,
        specializations: specializations,
        completed-assessments: u0,
        rating: u100,
        status: "active"
      }
    )

    (ok true)
  )
)

(define-public (request-assessment
  (equipment-id uint)
  (renter principal)
  (damage-description (string-ascii 500))
  (photos-hash (string-ascii 64)))
  (let
    (
      (assessment-id (var-get next-assessment-id))
      (fee (var-get assessment-fee))
    )
    (asserts! (> (len damage-description) u0) ERR-INVALID-INPUT)
    (asserts! (> (len photos-hash) u0) ERR-INVALID-INPUT)
    (asserts! (>= (stx-get-balance tx-sender) fee) ERR-INSUFFICIENT-PAYMENT)

    ;; Transfer assessment fee
    (try! (stx-transfer? fee tx-sender CONTRACT-OWNER))

    ;; Create assessment record
    (map-set damage-assessments
      { assessment-id: assessment-id }
      {
        equipment-id: equipment-id,
        renter: renter,
        owner: tx-sender,
        assessor: CONTRACT-OWNER, ;; Will be assigned later
        damage-description: damage-description,
        damage-severity: "pending",
        repair-cost: u0,
        assessment-date: block-height,
        photos-hash: photos-hash,
        status: "requested"
      }
    )

    (var-set next-assessment-id (+ assessment-id u1))
    (ok assessment-id)
  )
)

(define-public (assign-assessor (assessment-id uint) (assessor principal))
  (let
    (
      (assessment-data (unwrap! (get-assessment assessment-id) ERR-ASSESSMENT-NOT-FOUND))
      (assessor-info (unwrap! (get-assessor-info assessor) ERR-NOT-AUTHORIZED))
    )
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status assessor-info) "active") ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status assessment-data) "requested") ERR-ASSESSMENT-FINALIZED)

    (map-set damage-assessments
      { assessment-id: assessment-id }
      (merge assessment-data {
        assessor: assessor,
        status: "assigned"
      })
    )

    (ok true)
  )
)

(define-public (complete-assessment
  (assessment-id uint)
  (damage-severity (string-ascii 20))
  (repair-cost uint))
  (let
    (
      (assessment-data (unwrap! (get-assessment assessment-id) ERR-ASSESSMENT-NOT-FOUND))
      (assessor-info (unwrap! (get-assessor-info tx-sender) ERR-NOT-AUTHORIZED))
    )
    (asserts! (is-eq (get assessor assessment-data) tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status assessment-data) "assigned") ERR-ASSESSMENT-FINALIZED)
    (asserts! (> (len damage-severity) u0) ERR-INVALID-INPUT)
    (asserts! (> repair-cost u0) ERR-INVALID-INPUT)

    ;; Update assessment
    (map-set damage-assessments
      { assessment-id: assessment-id }
      (merge assessment-data {
        damage-severity: damage-severity,
        repair-cost: repair-cost,
        status: "completed"
      })
    )

    ;; Create payment record
    (map-set payment-records
      { assessment-id: assessment-id }
      {
        amount-due: repair-cost,
        amount-paid: u0,
        payment-date: u0,
        payment-status: "pending"
      }
    )

    ;; Update assessor stats
    (map-set certified-assessors
      { assessor: tx-sender }
      (merge assessor-info {
        completed-assessments: (+ (get completed-assessments assessor-info) u1)
      })
    )

    (ok true)
  )
)

(define-public (file-dispute (assessment-id uint) (dispute-reason (string-ascii 500)) (disputed-cost uint))
  (let
    (
      (dispute-id (var-get next-dispute-id))
      (assessment-data (unwrap! (get-assessment assessment-id) ERR-ASSESSMENT-NOT-FOUND))
      (fee (var-get dispute-fee))
    )
    (asserts! (or (is-eq tx-sender (get renter assessment-data)) (is-eq tx-sender (get owner assessment-data))) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status assessment-data) "completed") ERR-INVALID-INPUT)
    (asserts! (> (len dispute-reason) u0) ERR-INVALID-INPUT)
    (asserts! (>= (stx-get-balance tx-sender) fee) ERR-INSUFFICIENT-PAYMENT)

    ;; Transfer dispute fee
    (try! (stx-transfer? fee tx-sender CONTRACT-OWNER))

    ;; Create dispute record
    (map-set dispute-cases
      { dispute-id: dispute-id }
      {
        assessment-id: assessment-id,
        disputing-party: tx-sender,
        dispute-reason: dispute-reason,
        original-cost: (get repair-cost assessment-data),
        disputed-cost: disputed-cost,
        arbitrator: CONTRACT-OWNER,
        filing-date: block-height,
        resolution-date: u0,
        final-cost: u0,
        status: "filed"
      }
    )

    ;; Update assessment status
    (map-set damage-assessments
      { assessment-id: assessment-id }
      (merge assessment-data { status: "disputed" })
    )

    (var-set next-dispute-id (+ dispute-id u1))
    (ok dispute-id)
  )
)

(define-public (resolve-dispute (dispute-id uint) (final-cost uint))
  (let
    (
      (dispute-data (unwrap! (get-dispute dispute-id) ERR-DISPUTE-NOT-FOUND))
      (assessment-data (unwrap! (get-assessment (get assessment-id dispute-data)) ERR-ASSESSMENT-NOT-FOUND))
    )
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get status dispute-data) "filed") ERR-INVALID-INPUT)
    (asserts! (> final-cost u0) ERR-INVALID-INPUT)

    ;; Update dispute
    (map-set dispute-cases
      { dispute-id: dispute-id }
      (merge dispute-data {
        resolution-date: block-height,
        final-cost: final-cost,
        status: "resolved"
      })
    )

    ;; Update assessment
    (map-set damage-assessments
      { assessment-id: (get assessment-id dispute-data) }
      (merge assessment-data {
        repair-cost: final-cost,
        status: "finalized"
      })
    )

    ;; Update payment record
    (map-set payment-records
      { assessment-id: (get assessment-id dispute-data) }
      {
        amount-due: final-cost,
        amount-paid: u0,
        payment-date: u0,
        payment-status: "pending"
      }
    )

    (ok true)
  )
)

(define-public (make-payment (assessment-id uint))
  (let
    (
      (assessment-data (unwrap! (get-assessment assessment-id) ERR-ASSESSMENT-NOT-FOUND))
      (payment-data (unwrap! (get-payment-record assessment-id) ERR-ASSESSMENT-NOT-FOUND))
      (amount-due (get amount-due payment-data))
    )
    (asserts! (is-eq tx-sender (get renter assessment-data)) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get payment-status payment-data) "pending") ERR-INVALID-INPUT)
    (asserts! (>= (stx-get-balance tx-sender) amount-due) ERR-INSUFFICIENT-PAYMENT)

    ;; Transfer payment to equipment owner
    (try! (stx-transfer? amount-due tx-sender (get owner assessment-data)))

    ;; Update payment record
    (map-set payment-records
      { assessment-id: assessment-id }
      (merge payment-data {
        amount-paid: amount-due,
        payment-date: block-height,
        payment-status: "paid"
      })
    )

    (ok true)
  )
)

;; Admin functions
(define-public (set-assessment-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (> new-fee u0) ERR-INVALID-INPUT)
    (var-set assessment-fee new-fee)
    (ok true)
  )
)

(define-public (set-dispute-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (> new-fee u0) ERR-INVALID-INPUT)
    (var-set dispute-fee new-fee)
    (ok true)
  )
)
