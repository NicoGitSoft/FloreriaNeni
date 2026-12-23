import { Module } from "@medusajs/framework/utils"
import ReviewService from "./service"

export const REVIEWS = "neniReviews"
export default Module(REVIEWS, { service: ReviewService })
