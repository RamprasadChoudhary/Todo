function FieldError({ id, message }) {
    if (!message) return null
    return (
        <p id={id} role="alert" className="text-sm font-medium text-danger mt-1 text-left">
            {message}
        </p>
    )
}

export default FieldError
