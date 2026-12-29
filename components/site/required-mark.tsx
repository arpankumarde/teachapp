// The red star beside a question that must be answered. The field itself is marked required, so
// screen readers skip the star.
export function RequiredMark() {
  return (
    <span aria-hidden className="text-destructive">
      {" *"}
    </span>
  )
}
